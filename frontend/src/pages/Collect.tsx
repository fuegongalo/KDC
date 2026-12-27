/** Mobile-first collector workspace for selecting clients and managing today's list. */
import { useCallback, useEffect, useRef, useState } from "react";

import { api, ApiError } from "../api/client";
import type { User } from "../App";
import { useDialogs } from "../ui";
import { METHODS, Payment } from "./PaymentCard";
import TransactionModal from "./TransactionModal";
import { Icon } from "./Shell";

type Session = { id: number; market: string; date: string };
type MasterClient = { id: number; market: string; name: string; group: string; nid: string };
type Client = {
  id: number; section: string; name: string; group: string; mobile: string;
  balance: number; expected: number; confirm_amount: number; mine: boolean;
  paid: number; not_paid: boolean; loan_end: string; days_in_arrears: number | null;
};
type Recons = {
  collector_name: string;
  supervisor_name: string;
  transfer_from: { name: string; amount: number }[];
  transfer_to: { name: string; amount: number }[];
  transfer_received: number;
  transfer_sent: number;
  cash_collections: number;
  digital_collections: number;
  days_collections: number;
  disbursements_cash: number;
  disbursements_digital: number;
  disbursements_total: number;
  expenses: { transport: number; lunch: number; other: number };
  expenses_total: number;
  commissions: number;
  commission_details: { client_id: number; name: string; loan_amount: number; commission: number }[];
  overage: number;
  shortage: number;
  cash_at_close: number;
  formula: string;
  ambiguities: string[];
};
type SelectionTab = "scheduled" | "unscheduled" | "arrears" | "mine";
type CollectorPage = "select" | "home" | "search" | "recons" | "paid" | "activity";
type HomeCategory = "scheduled" | "arrears" | "unscheduled";

const SELECTION_TABS = [
  { id: "scheduled", label: "Scheduled", icon: "calendar" },
  { id: "unscheduled", label: "Unscheduled", icon: "list" },
  { id: "arrears", label: "Arrears", icon: "history" },
  { id: "mine", label: "My clients", icon: "contacts" },
] as const;
const HOME_CATEGORIES = [
  { id: "scheduled", label: "Scheduled" },
  { id: "arrears", label: "Arrears" },
  { id: "unscheduled", label: "Unscheduled" },
] as const;
const FIELD_NAV = [
  { id: "home", label: "List", icon: "list" },
  { id: "search", label: "Search", icon: "search" },
  { id: "recons", label: "Recons", icon: "bank" },
  { id: "activity", label: "Activity", icon: "history" },
] as const;
const RELOAD_MS = 30_000;
const mwk = (tambala: number) => `MWK ${(tambala / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 })}`;
const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Blantyre",
});
const shortDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Blantyre",
});
const today = () => new Date().toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Blantyre",
});
const categoryCount = (clients: Client[], id: HomeCategory) => clients.filter((client) => client.section === id).length;
const categoryLabels: Record<string, string> = {
  arrears: "Arrears", scheduled: "Scheduled", unscheduled: "Unscheduled",
};
const identityPart = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase();

function InfoTooltip({ id, label, notes }: { id: string; label: string; notes: string[] }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    };
    const dismissEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("keydown", dismissEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("keydown", dismissEscape);
    };
  }, [open]);

  if (!notes.length) return null;
  return (
    <span className="recons-info" ref={wrapper}>
      <button type="button" className="recons-info-button" aria-label={`Calculation details for ${label}`}
        aria-expanded={open} aria-describedby={open ? id : undefined} onClick={() => setOpen((value) => !value)}>
        <Icon name="info" />
      </button>
      {open && (
        <span className="recons-info-tooltip" id={id} role="tooltip">
          {notes.map((note) => <span key={note}>{note}</span>)}
        </span>
      )}
    </span>
  );
}

export default function Collect({ user, onSignOut }: { user?: User; onSignOut?: () => void }) {
  const { showAlert, confirm } = useDialogs();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [clients, setClients] = useState<Client[] | null>(null);
  const [page, setPage] = useState<CollectorPage>("select");
  const [selectionTab, setSelectionTab] = useState<SelectionTab>("scheduled");
  const [homeCategory, setHomeCategory] = useState<HomeCategory>("scheduled");
  const [search, setSearch] = useState("");
  const [busyIds, setBusyIds] = useState<Set<number>>(() => new Set());
  const [transactionClient, setTransactionClient] = useState<Client | null>(null);
  const [paidDetail, setPaidDetail] = useState<Payment | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const restoredSession = useRef<number | null>(null);
  const lastLoadError = useRef("");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [book, setBook] = useState("");
  const [recons, setRecons] = useState<Recons | null>(null);
  const [reconsDraft, setReconsDraft] = useState({
    supervisor_name: "", transfer_from: [] as { name: string; amount: number }[],
    transfer_to: [] as { name: string; amount: number }[],
    cash_disbursements: "", digital_disbursements: "",
    expenses_transport: "", expenses_lunch: "", expenses_other: "",
    overage: "", shortage: "",
  });
  const [masterClients, setMasterClients] = useState<MasterClient[]>([]);
  const reportLoadError = useCallback((message: string) => {
    if (lastLoadError.current === message) return;
    lastLoadError.current = message;
    void showAlert(message);
  }, [showAlert]);

  const load = useCallback(async () => {
    try {
      if (!session) {
        const openSessions = await api<Session[]>("/collect/sessions");
        setSessions(openSessions);
        const remembered = sessionStorage.getItem("kdc-collector-session");
        if (remembered) {
          const match = openSessions.find((item) => item.id === Number(remembered));
          if (match) setSession(match);
        }
      } else {
        setClients(await api<Client[]>(`/collect/sessions/${session.id}/clients`));
        setPayments(await api<Payment[]>(`/collect/sessions/${session.id}/payments`));
        setRecons(await api<Recons>(`/collect/sessions/${session.id}/recons`));
      }
      lastLoadError.current = "";
    } catch (e) {
      reportLoadError((e as Error).message);
      if ((e as ApiError).status === 404) setSession(null);
    }
  }, [session, reportLoadError]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), RELOAD_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!session) {
      restoredSession.current = null;
      return;
    }
    if (!clients || restoredSession.current === session.id) return;
    restoredSession.current = session.id;
    const started = sessionStorage.getItem(`kdc-collector-started:${session.id}`) === "1";
    if (started) setPage("home");
  }, [session, clients]);

  useEffect(() => {
    if (!profileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [profileOpen]);

  useEffect(() => {
    if (!paidDetail) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPaidDetail(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [paidDetail]);

  useEffect(() => {
    if (!recons) return;
    setReconsDraft({
      supervisor_name: recons.supervisor_name,
      transfer_from: recons.transfer_from,
      transfer_to: recons.transfer_to,
      cash_disbursements: String(recons.disbursements_cash),
      digital_disbursements: String(recons.disbursements_digital),
      expenses_transport: String(recons.expenses.transport),
      expenses_lunch: String(recons.expenses.lunch),
      expenses_other: String(recons.expenses.other),
      overage: String(recons.overage),
      shortage: String(recons.shortage),
    });
  }, [recons]);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  // "Other payments": search the master client list.
  useEffect(() => {
    if (page !== "search") return;
    const timer = window.setTimeout(() => {
      api<typeof masterClients>(`/collect/master-clients?search=${encodeURIComponent(search.trim())}`)
        .then(setMasterClients).catch((e: Error) => reportLoadError(e.message));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, search, reportLoadError]);

  const done = (message: string) => {
    setTransactionClient(null);
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 4000);
    void load();
  };

  async function openCard(client: Client) {
    if (client.section === "arrears" && !await confirm(`Open the transaction card for ${client.name}?`)) return;
    setTransactionClient(client);
  }

  async function toggleClient(client: Client) {
    const selected = !client.mine;
    if (!await confirm(selected ? `Select ${client.name}? Other collectors cannot select this client.`
      : `Release ${client.name}? Another collector can select this client.`, { danger: !selected })) return;
    setBusyIds((current) => new Set(current).add(client.id));
    try {
      await api(`/collect/clients/${client.id}/claim`, selected ? "POST" : "DELETE");
      setClients((current) => current?.map((item) =>
        item.id === client.id ? { ...item, mine: selected } : item) ?? null);
    } catch (e) {
      void showAlert((e as Error).message);
    } finally {
      setBusyIds((current) => {
        const next = new Set(current);
        next.delete(client.id);
        return next;
      });
    }
  }

  const selected = clients?.filter((client) => client.mine) ?? [];
  const selectedCount = selected.length;
  const expectedTotal = selected.reduce((sum, client) => sum + client.expected, 0);
  const route = user?.markets?.trim()
    ? `${user.markets.replace(/[,;]+/g, " & ").trim()} Route`
    : session ? `${session.market} Route` : "Field collections";
  const selectionCount = (id: SelectionTab) => (clients ?? []).filter((client) =>
    id === "mine" ? client.mine : client.section === id).length;
  const searchText = search.trim().toLocaleLowerCase();
  const visibleClients = (clients ?? []).filter((client) =>
    (selectionTab === "mine" ? client.mine : client.section === selectionTab) &&
    `${client.name} ${client.group} ${client.mobile}`.toLocaleLowerCase().includes(searchText));
  const collectionClients = selected.filter((client) => client.section === homeCategory &&
    `${client.name} ${client.group} ${client.mobile}`.toLocaleLowerCase().includes(searchText));
  const sessionClientForMasterClient = (masterClient: MasterClient) => {
    const matches = (clients ?? []).filter((client) =>
      identityPart(client.name) === identityPart(masterClient.name) &&
      identityPart(client.group) === identityPart(masterClient.group) &&
      identityPart(session?.market ?? "") === identityPart(masterClient.market));
    return matches.length === 1 ? matches[0] : null;
  };
  const categoryForMasterClient = (masterClient: MasterClient) => {
    const match = sessionClientForMasterClient(masterClient);
    return match ? categoryLabels[match.section] ?? "Unscheduled" : "Unscheduled";
  };
  const latestPaidByClient = Array.from(payments.reduce((latest, payment) => {
    const current = latest.get(payment.client_id);
    if (!current || payment.id > current.id) latest.set(payment.client_id, payment);
    return latest;
  }, new Map<number, Payment>()).values());
  const displayedMasterClients = masterClients.slice(0, 10);
  const overageNotes = recons?.ambiguities.filter((note) => /overage or shortage|overage is treated/i.test(note)) ?? [];
  const transferNotes = recons?.ambiguities.filter((note) => note.startsWith("Transfer from adds cash")) ?? [];
  const commissionNotes = recons?.ambiguities.filter((note) => note.includes("100,001")) ?? [];
  const expectedToday = mwk(expectedTotal);
  const expectedTodayFontSize = Math.max(14, Math.min(27, 320 / expectedToday.length));
  const profileInitials = user?.full_name.trim().split(/\s+/).slice(0, 2)
    .map((part) => part.charAt(0)).join("").toLocaleUpperCase() || "C";
  const profileButton = user && (
    <button type="button" className="collector-header-button" aria-label="My profile" title="My Profile"
      onClick={() => setProfileOpen(true)}><Icon name="profile" /></button>
  );
  const collectorBrand = (subtitle?: string) => (
    <div className="collector-brand">
      <span className="collector-brand-icon"><Icon name="shield" /></span>
      <span className="collector-brand-copy">
        <strong>KDC</strong>
        {subtitle && <span>{subtitle}</span>}
      </span>
    </div>
  );

  const beginSelection = () => {
    if (session) sessionStorage.removeItem(`kdc-collector-started:${session.id}`);
    setPage("select");
    setSelectionTab("scheduled");
    setSearch("");
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="collector-app">
      {!session ? (
        <>
          <header className="collector-header">
            <div className="collector-header-brand">
              {collectorBrand()}
              <time>{today()}</time>
            </div>
            <div className="collector-header-actions">
              {profileButton}
              {onSignOut && <button type="button" className="collector-header-button" aria-label="Sign out" onClick={onSignOut}>
                <Icon name="logout" />
              </button>}
            </div>
          </header>
          <main className="collector-main collector-main-sessions">
            <div className="collector-page-heading">
              <h1>Choose a session</h1>
              <p className="muted">Select an open collection session to begin.</p>
            </div>
            {!sessions && <p className="muted">Loading sessions…</p>}
            {sessions?.length === 0 && <section className="collector-empty">No open sessions. Ask the office to start one.</section>}
            <div className="collector-session-list">
              {sessions?.map((item) => (
                <button key={item.id} className="collector-session-card" onClick={() => {
                  setClients(null);
                  setSelectionTab("scheduled");
                  setSearch("");
                  sessionStorage.setItem("kdc-collector-session", String(item.id));
                  setSession(item);
                  setPage(sessionStorage.getItem(`kdc-collector-started:${item.id}`) === "1" ? "home" : "select");
                }}>
                  <span className="collector-session-icon"><Icon name="calendar" /></span>
                  <span className="collector-session-copy">
                    <strong>{item.market}</strong>
                    <span>{longDate(item.date)}</span>
                  </span>
                  <Icon name="open" />
                </button>
              ))}
            </div>
            <button type="button" className="collector-refresh" onClick={() => void load()}>Refresh sessions</button>
          </main>
        </>
      ) : (
        <>
          <header className={page === "home" ? "collection-header" : "collector-header"}>
            {page === "home" ? (
              <>
                {collectorBrand(route)}
                <div className="collection-header-actions">
                  <time className="collection-date">{shortDate(session.date)}</time>
                  {profileButton}
                  {onSignOut && <button type="button" className="collector-header-button" aria-label="Sign out"
                    title="Sign out" onClick={onSignOut}><Icon name="logout" /></button>}
                </div>
              </>
            ) : (
              <>
                <div className="collector-header-brand">
                  {collectorBrand(session.market)}
                  <time>{longDate(session.date)}</time>
                </div>
                <div className="collector-header-actions">
                  {page === "paid" && (
                    <button type="button" className="collector-header-button" aria-label="Back to dashboard"
                      title="Back to dashboard" onClick={() => setPage("home")}><Icon name="back" /></button>
                  )}
                  <button type="button" className="collector-header-button" aria-label="Change collection session"
                    title="Change collection session" onClick={() => { setClients(null); setSession(null); setPage("select"); }}>
                    <Icon name="calendar" />
                  </button>
                  {profileButton}
                  {onSignOut && <button type="button" className="collector-header-button" aria-label="Sign out"
                    title="Sign out" onClick={onSignOut}><Icon name="logout" /></button>}
                </div>
              </>
            )}
          </header>

          {page === "select" && (
            <>
              <main className="collector-main">
                <div className="collector-page-heading">
                  <h1>Select clients</h1>
                  <p className="muted">{session.market} · {selectedCount} selected</p>
                </div>
                <label className="collector-search">
                  <Icon name="search" />
                  <input type="search" aria-label="Search clients" placeholder="Search by client or group"
                    value={search} onChange={(event) => setSearch(event.target.value)} />
                </label>
                {!clients && <p className="muted collector-loading">Loading clients…</p>}
                {clients && visibleClients.length === 0 && (
                  <section className="collector-empty">
                    {searchText ? "No clients match your search." : `No clients in ${SELECTION_TABS.find((item) => item.id === selectionTab)?.label}.`}
                  </section>
                )}
                <div className="collector-client-list">
                  {visibleClients.map((client) => (
                    <article className={`collector-client-card${client.mine ? " selected" : ""}`} key={client.id}>
                      <div className="collector-client-details">
                        <h2>{client.name}</h2>
                        <p>Group {client.group}</p>
                        <div className="collector-client-amounts">
                          <div><span>Total balance</span><strong>{mwk(client.balance)}</strong></div>
                          <div><span>Expected today</span><strong>{client.expected > 0 ? mwk(client.expected) : "—"}</strong></div>
                        </div>
                      </div>
                      <label className="collector-checkbox" aria-label={`${client.mine ? "Release" : "Select"} ${client.name}`}>
                        <input type="checkbox" checked={client.mine} disabled={busyIds.has(client.id)}
                          onChange={() => void toggleClient(client)} />
                        <span aria-hidden="true"><Icon name="confirm" /></span>
                      </label>
                    </article>
                  ))}
                </div>
              </main>
              <div className="collector-continue">
                <button type="button" className="collector-continue-button" disabled={!selectedCount}
                  onClick={() => {
                    if (session) sessionStorage.setItem(`kdc-collector-started:${session.id}`, "1");
                    setPage("home");
                    setHomeCategory("scheduled");
                    setSearch("");
                    window.scrollTo({ top: 0 });
                  }}>
                  <span>Confirm selections</span>
                  <span className="collector-continue-count">{selectedCount}</span>
                  <Icon name="open" />
                </button>
              </div>
              <nav className="collector-bottom-nav" aria-label="Client categories">
                {SELECTION_TABS.map((item) => (
                  <button key={item.id} className={selectionTab === item.id ? "collector-nav-item active" : "collector-nav-item"}
                    aria-current={selectionTab === item.id ? "page" : undefined} onClick={() => setSelectionTab(item.id)}>
                    <span className="collector-nav-icon"><Icon name={item.icon} /></span>
                    <span className="collector-nav-label">{item.label}</span>
                    <span className="collector-nav-count">{selectionCount(item.id)}</span>
                  </button>
                ))}
              </nav>
            </>
          )}

          {page === "home" && (
            <>
              <main className="collection-main">
                <section className="collection-summary" aria-label="Daily collection summary">
                  <div className="collection-summary-copy">
                    <span>Expected today</span>
                    <strong style={{ fontSize: `${expectedTodayFontSize}px` }}>{expectedToday}</strong>
                    <small>{selectedCount} {selectedCount === 1 ? "client" : "clients"} selected</small>
                  </div>
                  <span className="collection-summary-icon"><Icon name="payments" /></span>
                </section>
                <section className="collector-dashboard-actions" aria-label="Collector quick actions">
                  <button type="button" onClick={() => { setPage("paid"); setSearch(""); }}>
                    <Icon name="payments" /><span>Paid clients</span>
                  </button>
                  <button type="button" onClick={() => setPage("recons")}><Icon name="bank" /><span>Recons</span></button>
                  <button type="button" onClick={beginSelection}><Icon name="edit" /><span>Edit clients</span></button>
                  <button type="button" onClick={() => setPage("activity")}><Icon name="history" /><span>Activity</span></button>
                </section>
                <div className="collection-category-tabs" role="tablist" aria-label="Selected client categories">
                  {HOME_CATEGORIES.map((category) => (
                    <button key={category.id} type="button" role="tab" aria-selected={homeCategory === category.id}
                      className={homeCategory === category.id ? "active" : ""}
                      onClick={() => { setHomeCategory(category.id); setSearch(""); }}>
                      {category.label} {categoryCount(selected, category.id)}
                    </button>
                  ))}
                </div>
                <label className="collection-search">
                  <Icon name="search" />
                  <input type="search" aria-label="Search selected clients" placeholder="Search client, group, or phone..."
                    value={search} onChange={(event) => setSearch(event.target.value)} />
                </label>
                {clients && collectionClients.length === 0 && (
                  <section className="collector-empty">
                    {searchText ? "No clients match your search." : `No selected clients in ${HOME_CATEGORIES.find((item) => item.id === homeCategory)?.label}.`}
                  </section>
                )}
                <section className="collection-client-list" role="tabpanel">
                  {collectionClients.map((client) => (
                    <article className="collection-client-card" key={client.id} role="button" tabIndex={0}
                      aria-label={`Record a payment for ${client.name}`}
                      onClick={() => void openCard(client)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          void openCard(client);
                        }
                      }}>
                      <div className="collection-client-top">
                        <div className="collection-client-copy">
                          <h2>{client.name}</h2>
                          <span>{client.group} · {session.market}</span>
                          {client.section === "unscheduled" && client.mobile && <span className="collection-mobile">{client.mobile}</span>}
                        </div>
                        <span className={`collection-status${client.section === "arrears" ? " arrears" : ""}`}>
                          {client.paid > 0 ? "Paid" : client.not_paid ? "Not paid" : client.section === "arrears" ? "Arrears" : "Awaiting entry"}
                        </span>
                      </div>
                      <div className="collection-expected">
                        <span>Expected</span>
                        <strong>{client.expected > 0 ? mwk(client.expected) : "—"}</strong>
                      </div>
                    </article>
                  ))}
                </section>
                <button type="button" className="collection-edit-button" onClick={beginSelection}>
                  <Icon name="edit" /> Edit client selections
                </button>
              </main>
              <nav className="collection-bottom-nav" aria-label="Field app navigation">
                {FIELD_NAV.map((item) => (
                  <button key={item.id} type="button" className={page === item.id ? "active" : ""}
                    aria-current={page === item.id ? "page" : undefined}
                    onClick={() => { setPage(item.id); setSearch(""); window.scrollTo({ top: 0 }); }}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </>
          )}

          {(page === "search" || page === "paid" || page === "recons" || page === "activity") && (
            <>
              <main className="collection-main">
                {page === "search" ? (
                  <>
                    <h1>Other payments</h1>
                    <label className="collection-search">
                      <Icon name="search" />
                      <input type="search" aria-label="Search all clients" placeholder="Type 3 or more characters"
                        value={search} onChange={(event) => setSearch(event.target.value)} />
                    </label>
                    {masterClients.length > 10 && (
                      <p className="muted search-result-count" role="status">
                        Showing 10 of {masterClients.length} results. Refine your search to narrow the list.
                      </p>
                    )}
                    {displayedMasterClients.map((c) => {
                      const matchedClient = sessionClientForMasterClient(c);
                      const canOpenTransaction = matchedClient?.mine === true;
                      const category = categoryForMasterClient(c);
                      return (
                        <article className={`collection-client-card search-client-card${canOpenTransaction ? " actionable" : ""}`}
                          key={c.id} role={canOpenTransaction ? "button" : undefined}
                          tabIndex={canOpenTransaction ? 0 : undefined}
                          aria-label={canOpenTransaction ? `Open transaction card for ${c.name}` : undefined}
                          onClick={canOpenTransaction && matchedClient ? () => void openCard(matchedClient) : undefined}
                          onKeyDown={canOpenTransaction && matchedClient ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              void openCard(matchedClient);
                            }
                          } : undefined}>
                          <div className="collection-client-top">
                            <div className="collection-client-copy">
                              <h2>{c.name}</h2>
                              <span>{c.group} · {c.market}</span>
                            </div>
                            <span className={`collection-status${category === "Arrears" ? " arrears" : ""}`}>{category}</span>
                          </div>
                          <span className="muted search-client-nid">NID {c.nid || "not known"}</span>
                          {!canOpenTransaction && (
                            <span className="muted search-client-unavailable">
                              {matchedClient ? "Select this client in the collection list to record a payment."
                                : "This client is not available in the current session."}
                            </span>
                          )}
                        </article>
                      );
                    })}
                  </>
                ) : page === "paid" ? (
                  <>
                    <h1>Paid clients</h1>
                    <p className="muted">Confirmed in this session</p>
                    {latestPaidByClient.length === 0
                      ? <section className="collector-empty">No paid clients yet.</section>
                      : latestPaidByClient.map((payment) => {
                        const total = payments.filter((item) => item.client_id === payment.client_id)
                          .reduce((sum, item) => sum + item.amount, 0);
                        return (
                          <article className="collection-client-card paid-client-card" key={payment.client_id}
                            role="button" tabIndex={0} aria-label={`View latest payment details for ${payment.name}`}
                            onClick={() => setPaidDetail(payment)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                setPaidDetail(payment);
                              }
                            }}>
                            <h2>{payment.name}</h2>
                            <span>{payment.group}</span>
                            <div className="collection-expected">
                              <span>Total paid</span><strong>{mwk(total)}</strong>
                            </div>
                          </article>
                        );
                      })}
                  </>
                ) : page === "recons" ? (
                  <>
                    <h1>Recons</h1>
                    {recons && (
                      <section className="recons-summary" aria-label="Reconciliation summary">
                        <div><span>Collector</span><b>{recons.collector_name}</b></div>
                        <label>Supervisor's name
                          <input value={reconsDraft.supervisor_name}
                            onChange={(e) => setReconsDraft({ ...reconsDraft, supervisor_name: e.target.value })} />
                        </label>
                        <div><span>Day's collections</span><b>{mwk(recons.days_collections)}</b></div>
                        <div><span>Cash collections</span><b>{mwk(recons.cash_collections)}</b></div>
                        <div><span>Digital collections</span><b>{mwk(recons.digital_collections)}</b></div>
                        <div><span className="recons-summary-label">Loan commissions
                          <InfoTooltip id="recons-commission-note" label="loan commissions" notes={commissionNotes} />
                        </span><b>{mwk(recons.commissions)}</b></div>
                        <div><span>Disbursements</span><b>{mwk(recons.disbursements_total)}</b></div>
                        <div><span className="recons-summary-label">Transfers received
                          <InfoTooltip id="recons-transfer-received-note" label="transfers received" notes={transferNotes} />
                        </span><b>{mwk(recons.transfer_received)}</b></div>
                        <div><span className="recons-summary-label">Transfers sent
                          <InfoTooltip id="recons-transfer-sent-note" label="transfers sent" notes={transferNotes} />
                        </span><b>{mwk(recons.transfer_sent)}</b></div>
                        <div><span>Day's expenses</span><b>{mwk(recons.expenses_total)}</b></div>
                        <div><span className="recons-summary-label">Day's overage
                          <InfoTooltip id="recons-overage-note" label="day's overage" notes={overageNotes} />
                        </span><b>{mwk(recons.overage)}</b></div>
                        <div><span className="recons-summary-label">Day's shortages
                          <InfoTooltip id="recons-shortage-note" label="day's shortages" notes={overageNotes} />
                        </span><b>{mwk(recons.shortage)}</b></div>
                        <div className="recons-cash-close"><span>Cash at close of business</span><b>{mwk(recons.cash_at_close)}</b></div>
                      </section>
                    )}
                    <section className="recons-form">
                      <h2>Cash reconciliation entries</h2>
                      <div className="recons-transfer-list">
                        <h3>Amount transfers from</h3>
                        {reconsDraft.transfer_from.map((row, index) => (
                          <div className="recons-transfer-row" key={`from-${index}`}>
                            <input aria-label={`Transfer from collector ${index + 1}`}
                              placeholder="Source collector"
                              value={row.name}
                              onChange={(e) => setReconsDraft({
                                ...reconsDraft,
                                transfer_from: reconsDraft.transfer_from.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, name: e.target.value } : item),
                              })} />
                            <input inputMode="decimal" aria-label={`Transfer from amount ${index + 1}`}
                              placeholder="MWK"
                              value={row.amount / 100 || ""}
                              onChange={(e) => setReconsDraft({
                                ...reconsDraft,
                                transfer_from: reconsDraft.transfer_from.map((item, itemIndex) =>
                                  itemIndex === index
                                    ? { ...item, amount: Math.round(Number(e.target.value.replace(/[^\d.]/g, "")) * 100) }
                                    : item),
                              })} />
                          </div>
                        ))}
                        <button type="button" className="btn" onClick={() => setReconsDraft({
                          ...reconsDraft, transfer_from: [...reconsDraft.transfer_from, { name: "", amount: 0 }],
                        })}>Add transfer from</button>
                      </div>
                      <div className="recons-transfer-list">
                        <h3>Amount transfers to</h3>
                        {reconsDraft.transfer_to.map((row, index) => (
                          <div className="recons-transfer-row" key={`to-${index}`}>
                            <input aria-label={`Transfer to collector ${index + 1}`}
                              placeholder="Destination collector"
                              value={row.name}
                              onChange={(e) => setReconsDraft({
                                ...reconsDraft,
                                transfer_to: reconsDraft.transfer_to.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, name: e.target.value } : item),
                              })} />
                            <input inputMode="decimal" aria-label={`Transfer to amount ${index + 1}`}
                              placeholder="MWK"
                              value={row.amount / 100 || ""}
                              onChange={(e) => setReconsDraft({
                                ...reconsDraft,
                                transfer_to: reconsDraft.transfer_to.map((item, itemIndex) =>
                                  itemIndex === index
                                    ? { ...item, amount: Math.round(Number(e.target.value.replace(/[^\d.]/g, "")) * 100) }
                                    : item),
                              })} />
                          </div>
                        ))}
                        <button type="button" className="btn" onClick={() => setReconsDraft({
                          ...reconsDraft, transfer_to: [...reconsDraft.transfer_to, { name: "", amount: 0 }],
                        })}>Add transfer to</button>
                      </div>
                      <div className="recons-grid">
                        <label>Cash disbursements<input inputMode="decimal" value={reconsDraft.cash_disbursements}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, cash_disbursements: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Digital disbursements<input inputMode="decimal" value={reconsDraft.digital_disbursements}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, digital_disbursements: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Transport<input inputMode="decimal" value={reconsDraft.expenses_transport}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, expenses_transport: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Lunch<input inputMode="decimal" value={reconsDraft.expenses_lunch}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, expenses_lunch: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Other expense<input inputMode="decimal" value={reconsDraft.expenses_other}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, expenses_other: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Overage<input inputMode="decimal" value={reconsDraft.overage}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, overage: e.target.value.replace(/[^\d]/g, "") })} /></label>
                        <label>Shortage<input inputMode="decimal" value={reconsDraft.shortage}
                          onChange={(e) => setReconsDraft({ ...reconsDraft, shortage: e.target.value.replace(/[^\d]/g, "") })} /></label>
                      </div>
                      <button type="button" className="collector-continue-button" onClick={async () => {
                        if (!session) return;
                        if (!await confirm("Save this Recons entry for the supervisor?")) return;
                        const mwkToTambala = (value: string) => Math.round(Number(value || 0) * 100);
                        try {
                          const saved = await api<Recons>(`/collect/sessions/${session.id}/recons`, "POST", {
                            supervisor_name: reconsDraft.supervisor_name,
                            transfer_from: reconsDraft.transfer_from,
                            transfer_to: reconsDraft.transfer_to,
                            cash_disbursements: mwkToTambala(reconsDraft.cash_disbursements),
                            digital_disbursements: mwkToTambala(reconsDraft.digital_disbursements),
                            expenses_transport: mwkToTambala(reconsDraft.expenses_transport),
                            expenses_lunch: mwkToTambala(reconsDraft.expenses_lunch),
                            expenses_other: mwkToTambala(reconsDraft.expenses_other),
                            overage: mwkToTambala(reconsDraft.overage),
                            shortage: mwkToTambala(reconsDraft.shortage),
                          });
                          setRecons(saved);
                          await showAlert("Recons saved.");
                        } catch (e) {
                          await showAlert((e as Error).message);
                        }
                      }}>Save Recons</button>
                    </section>
                  </>
                ) : (
                  <>
                    <h1>Activity log</h1>
                    {payments.length === 0
                      ? <section className="collector-empty">No activity recorded in this session.</section>
                      : <ul className="collector-activity-list">
                        {payments.map((payment) => (
                          <li className="collector-activity-item" key={payment.id}>
                            <span className="collector-activity-icon">
                              <Icon name={payment.method === "cash" ? "payments"
                                : payment.method === "bank_transfer" ? "bank" : "phone"} />
                            </span>
                            <span className="collector-activity-details">
                              <strong>{payment.name}</strong>
                              <span>Payment confirmed · {METHODS[payment.method]}</span>
                            </span>
                            <strong className="collector-activity-amount">{mwk(payment.amount)}</strong>
                          </li>
                        ))}
                      </ul>}
                  </>
                )}
              </main>
              <nav className="collection-bottom-nav" aria-label="Field app navigation">
                {FIELD_NAV.map((item) => (
                  <button key={item.id} type="button" className={page === item.id ? "active" : ""}
                    aria-current={page === item.id ? "page" : undefined}
                    onClick={() => { setPage(item.id); setSearch(""); window.scrollTo({ top: 0 }); }}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </>
          )}
        </>
      )}
      {profileOpen && user && (
        <div className="collector-profile-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setProfileOpen(false);
        }}>
          <section className="collector-profile-modal" role="dialog" aria-modal="true"
            aria-labelledby="collector-profile-title">
            <header className="collector-profile-heading">
              <h2 id="collector-profile-title">My Profile</h2>
              <button type="button" className="collector-header-button" aria-label="Close profile"
                onClick={() => setProfileOpen(false)}><Icon name="close" /></button>
            </header>
            <div className="collector-profile-identity">
              <span className="collector-profile-avatar" aria-hidden="true">{profileInitials}</span>
              <div><h3>{user.full_name}</h3><span>Collector</span></div>
            </div>
            <dl className="collector-profile-details">
              <div><dt>Phone</dt><dd>{user.phone || "Not set"}</dd></div>
              <div><dt>Username</dt><dd>{user.username}</dd></div>
              <div><dt>Markets</dt><dd>{user.markets?.trim() || "Not assigned"}</dd></div>
              <div><dt>Collection session</dt>
                <dd>{session ? `${session.market} · ${longDate(session.date)}` : "No active session"}</dd>
              </div>
            </dl>
            <div className="collector-profile-actions">
              <button type="button" className="btn" onClick={() => setProfileOpen(false)}>Close</button>
              {onSignOut && <button type="button" className="btn btn-danger" onClick={() => {
                setProfileOpen(false);
                onSignOut();
              }}>Sign out</button>}
            </div>
          </section>
        </div>
      )}
      {paidDetail && (
        <div className="paid-detail-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPaidDetail(null);
        }}>
          <section className="paid-detail-modal" role="dialog" aria-modal="true"
            aria-labelledby="paid-detail-title">
            <header className="paid-detail-heading">
              <div>
                <h2 id="paid-detail-title">Latest payment</h2>
                <p>{paidDetail.name} · {paidDetail.group}</p>
              </div>
              <button type="button" className="collector-header-button" aria-label="Close payment details"
                onClick={() => setPaidDetail(null)}><Icon name="close" /></button>
            </header>
            <dl className="paid-detail-fields">
              <div><dt>Amount paid</dt><dd>{mwk(paidDetail.amount)}</dd></div>
              <div><dt>Payment method</dt><dd>{METHODS[paidDetail.method] ?? paidDetail.method}</dd></div>
              <div><dt>Receipt</dt><dd>{[paidDetail.receipt_book, paidDetail.receipt_number].filter(Boolean).join(" / ") || "—"}</dd></div>
              <div><dt>Reference</dt><dd>{paidDetail.reference || "—"}</dd></div>
              <div><dt>Collector</dt><dd>{paidDetail.collector || "—"}</dd></div>
              <div><dt>Confirmed</dt><dd>{new Intl.DateTimeFormat("en-GB", {
                dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre",
              }).format(new Date(paidDetail.confirmed_at))}</dd></div>
            </dl>
            <button type="button" className="btn paid-detail-close" onClick={() => setPaidDetail(null)}>Close</button>
          </section>
        </div>
      )}
      {transactionClient && session && (
        <TransactionModal client={transactionClient} market={session.market} book={book} onBook={setBook}
          collectionDate={session.date} onClose={() => setTransactionClient(null)} onDone={done} />
      )}
      {toast && <div className="transaction-toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
