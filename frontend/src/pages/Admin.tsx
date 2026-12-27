import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

import { api } from "../api/client";
import type { User } from "../App";
import Shell, { Icon, IconButton } from "./Shell";
import Clients from "./Clients";
import Sessions from "./Sessions";
import Matches from "./Matches";
import Collect from "./Collect";
import ActivityLog from "./ActivityLog";
import { FilterableTable, useDialogs } from "../ui";

type Account = { id: number; username: string; full_name: string; role: string; phone: string; markets: string; last_login: string | null; active: boolean; locked: boolean };
type Phone = { id: number; collector: string; username: string; label: string; status: string; requested_at: string };
type Entry = { id: number; at: string; actor: string; action: string; target: string };

const ROLE_NAMES: Record<string, string> = { collector: "Collector", office: "Office staff", manager: "Management", admin: "Administrator" };
const model = (agent: string) => agent.match(/Android [\d.]+; ([^);]+)/)?.[1]?.replace(/^K$/, "Android phone") ?? (agent.includes("Windows") ? "Windows PC browser" : "Phone or browser");
const EMPTY = { username: "", full_name: "", role: "collector", secret: "", phone: "", markets: "" };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Blantyre" });

export default function Admin({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const { confirm, showAlert } = useDialogs();
  const [tab, setTab] = useState<"users" | "collectors" | "log" | "sessions" | "clients" | "matches" | "collect">("users");
  const [users, setUsers] = useState<Account[]>([]);
  const [phones, setPhones] = useState<Phone[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [setupKey, setSetupKey] = useState("");
  const [reset, setReset] = useState<{ user: Account; secret: string } | null>(null);

  const [view, setView] = useState<"records" | "requests">("records");
  const nameBox = useRef<HTMLInputElement>(null);
  const [edit, setEdit] = useState<Account | null>(null);
  const [details, setDetails] = useState<Account | null>(null);
  const [detailLog, setDetailLog] = useState<Entry[] | null>(null);
  const [detailLogError, setDetailLogError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    try {
      setUsers(await api<Account[]>("/admin/users"));
      setPhones(await api<Phone[]>("/admin/devices"));
    } catch (e) {
      void showAlert((e as Error).message);
    }
  }, [showAlert]);
  useEffect(() => { void load(); }, [load, tab]);
  useEffect(() => {
    if (!details) return;
    let current = true;
    setDetailLog(null);
    setDetailLogError("");
    void api<Entry[]>(`/admin/users/${details.id}/audit`)
      .then((entries) => { if (current) setDetailLog(entries); })
      .catch((e: Error) => {
        if (current) {
          setDetailLogError(e.message);
          void showAlert(e.message);
        }
      });
    return () => { current = false; };
  }, [details?.id, showAlert]);
  useEffect(() => {
    if (!edit && !reset && !details) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEdit(null);
        setReset(null);
        setDetails(null);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [edit, reset, details]);

  async function run(action: () => Promise<{ setup_key?: string | null } | unknown>, done: string) {
    try {
      const result = (await action()) as { setup_key?: string | null };
      setSetupKey(result?.setup_key ?? "");
      void showAlert(done);
      await load();
      return true;
    } catch (e) {
      void showAlert((e as Error).message);
      return false;
    }
  }

  async function addUser(event: FormEvent) {
    event.preventDefault();
    if (!await confirm(`Create the user ${form.username}?`)) return;
    if (await run(() => api("/admin/users", "POST", form), "User added.")) setForm(EMPTY);
  }

  async function saveSecret(event: FormEvent) {
    event.preventDefault();
    if (!reset) return;
    if (!await confirm(`Save new sign-in details for ${reset.user.full_name}? The user must sign in again.`, { danger: true })) return;
    const ok = await run(() => api(`/admin/users/${reset.user.id}/secret`, "PUT", { secret: reset.secret }),
      `New sign-in details saved for ${reset.user.username}.`);
    if (ok) setReset(null);
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!edit) return;
    const { id, full_name, phone, markets } = edit;
    if (!await confirm(`Save the changes to ${full_name}?`)) return;
    if (await run(() => api(`/admin/users/${id}`, "PATCH", { full_name, phone, markets }), "Saved.")) setEdit(null);
  }

  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });
  const waiting = phones.filter((p) => p.status === "pending").length;
  const collector = form.role === "collector";

  const statusOf = (u: Account) => (!u.active ? "Disabled" : u.locked ? "Locked" : "Active");
  const chip = (text: string) => (
    <span className={`chip ${text === "Active" ? "chip-ok" : text === "Locked" ? "chip-warn" : "chip-err"}`}>{text}</span>
  );
  const post = (path: string, done: string) => run(() => api(path, "POST"), done);
  const editUser = (account: Account) => {
    setEdit({ ...account });
    setReset(null);
    setDetails(null);
  };
  const resetSecretFor = (account: Account) => {
    setReset({ user: account, secret: "" });
    setEdit(null);
    setDetails(null);
  };
  const openDetails = (account: Account) => {
    setDetails(account);
    setEdit(null);
    setReset(null);
  };
  async function toggleUser(account: Account) {
    if (!await confirm(account.active ? `Disable ${account.full_name}? The user cannot sign in.` : `Enable ${account.full_name}? The user can sign in again.`,
      { danger: account.active })) return;
    const ok = await post(`/admin/users/${account.id}/${account.active ? "disable" : "enable"}`, "Saved.");
    if (ok) setDetails(null);
  }
  async function deleteUser(account: Account) {
    if (!await confirm(`Delete ${account.full_name}? You cannot undo this.`, { danger: true })) return;
    const ok = await run(() => api(`/admin/users/${account.id}`, "DELETE"), "User deleted.");
    if (ok) setDetails(null);
  }
  const shown = users.filter((u) =>
    `${u.full_name} ${u.username}`.toLowerCase().includes(search.toLowerCase()) &&
    (!role || u.role === role) && (!status || statusOf(u) === status));
  const accountActions = (account: Account) => (
    <>
      <IconButton label={`Open details for ${account.full_name}`} name="open" onClick={() => openDetails(account)} />
      <IconButton label={`Edit ${account.full_name}`} name="edit" onClick={() => editUser(account)} />
      <IconButton label={account.active ? `Disable ${account.full_name}` : `Enable ${account.full_name}`}
        name={account.active ? "disable" : "unlock"} onClick={() => void toggleUser(account)} />
      <IconButton label={`Reset ${account.role === "collector" ? "PIN" : "password"} for ${account.full_name}`}
        name="reset" onClick={() => resetSecretFor(account)} />
      {account.locked && <IconButton label={`Unlock ${account.full_name}`} name="unlock"
        onClick={async () => {
          if (await confirm(`Unlock ${account.full_name}? The user can try to sign in again.`)) void post(`/admin/users/${account.id}/unlock`, "Account unlocked.");
        }} />}
      {account.id !== user.id && <IconButton label={`Delete ${account.full_name}`} name="delete" danger
        onClick={() => void deleteUser(account)} />}
    </>
  );
  const removePhone = async (p: Phone, word: string) => {
    if (await confirm(`${word} the phone of ${p.collector}? This phone cannot open KDC.`, { danger: true })) void post(`/admin/devices/${p.id}/remove`, "Phone removed.");
  };
  const pending = phones.filter((p) => p.status === "pending");

  const items = [
    { id: "users", label: "Users", icon: "group" as const },
    { id: "collectors", label: waiting ? `Collectors (${waiting})` : "Collectors", icon: "badge" as const },
    { id: "sessions", label: "Sessions", icon: "calendar" as const },
    { id: "clients", label: "Client list", icon: "contacts" as const },
    { id: "matches", label: "Saved matches", icon: "link" as const },
    { id: "collect", label: "Collection", icon: "badge" as const },
    { id: "log", label: "Activity log", icon: "history" as const },
  ];
  const select = (id: string) => {
    setTab(id as typeof tab);
    setEdit(null);
    setReset(null);
    setDetails(null);
  };

  return (
    <Shell items={items} current={tab} onSelect={select} user={user} onSignOut={onSignOut}>
        {tab === "sessions" && <Sessions />}
        {tab === "clients" && <Clients />}
        {tab === "matches" && <Matches />}
        {tab === "collect" && <Collect />}
        {(tab === "users" || tab === "collectors") && (
  <div className="head">
            <div>
              <h1>{tab === "users" ? "Users" : tab === "collectors" ? "Collectors" : "Activity log"}</h1>
              <p className="muted">{tab === "users" ? "Manage collector, office, management and administrator accounts."
                : tab === "collectors" ? "Manage collector profiles, markets and registered phones." : "The last 200 actions."}</p>
            </div>
            {tab === "users" && (
              <button className="btn btn-primary" onClick={() => nameBox.current?.focus()}><Icon name="add" />Add user</button>
            )}
          </div>
        )}
        {setupKey && (
          <section className="card">
            <h3>Setup key (shown one time)</h3>
            <p>Give this key to the person. The person adds it to an authenticator app.</p>
            <p className="key">{setupKey.match(/.{1,4}/g)?.join(" ")}</p>
            <button className="btn" onClick={() => setSetupKey("")}>Hide the key</button>
          </section>
        )}
        {edit && (
          <div className="modal-backdrop" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEdit(null);
          }}>
            <form className="card modal modal-medium" role="dialog" aria-modal="true"
              aria-labelledby="edit-user-title" onSubmit={saveEdit}>
              <div className="modal-heading">
                <h2 id="edit-user-title">Edit user</h2>
                <button type="button" className="btn icon-button" aria-label="Close edit user"
                  title="Close" onClick={() => setEdit(null)}><Icon name="close" /></button>
              </div>
              <p className="muted">{edit.username} · {ROLE_NAMES[edit.role]}</p>
              <label>Full name<input autoFocus value={edit.full_name} required
                onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} /></label>
              <label>Phone number<input value={edit.phone}
                onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
              <label>Markets<input value={edit.markets}
                onChange={(e) => setEdit({ ...edit, markets: e.target.value })} /></label>
              <div className="row modal-actions">
                <button className="btn btn-primary">Save changes</button>
                <button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button>
              </div>
            </form>
          </div>
        )}
        {reset && (
          <div className="modal-backdrop" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setReset(null);
          }}>
            <form className="card modal modal-medium" role="dialog" aria-modal="true"
              aria-labelledby="reset-user-title" onSubmit={saveSecret}>
              <div className="modal-heading">
                <h2 id="reset-user-title">Reset {reset.user.role === "collector" ? "PIN" : "password"}</h2>
                <button type="button" className="btn icon-button" aria-label="Close password reset"
                  title="Close" onClick={() => setReset(null)}><Icon name="close" /></button>
              </div>
              <p className="muted">{reset.user.full_name} ({reset.user.username})</p>
              <label>New {reset.user.role === "collector" ? "PIN" : "password"}
                <input type="password" value={reset.secret} autoComplete="new-password" required
                  onChange={(e) => setReset({ ...reset, secret: e.target.value })} />
              </label>
              <div className="row modal-actions">
                <button className="btn btn-primary">Save new sign-in details</button>
                <button type="button" className="btn" onClick={() => setReset(null)}>Cancel</button>
              </div>
            </form>
          </div>
        )}
        {details && (
          <div className="modal-backdrop" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetails(null);
          }}>
            <section className="card modal modal-details" role="dialog" aria-modal="true"
              aria-labelledby="user-details-title">
              <div className="modal-heading">
                <div>
                  <h2 id="user-details-title">{details.full_name}</h2>
                  <p className="muted">{details.username}</p>
                </div>
                <button type="button" className="btn icon-button" aria-label="Close user details"
                  title="Close" onClick={() => setDetails(null)}><Icon name="close" /></button>
              </div>
              <dl className="user-details">
                <div><dt>Role</dt><dd>{ROLE_NAMES[details.role]}</dd></div>
                <div><dt>Status</dt><dd>{chip(statusOf(details))}</dd></div>
                <div><dt>Phone</dt><dd>{details.phone || "Not set"}</dd></div>
                <div><dt>Markets</dt><dd>{details.markets || "Not set"}</dd></div>
                <div><dt>Last sign-in</dt><dd>{details.last_login ? when(details.last_login) : "Never"}</dd></div>
              </dl>
              <div className="content">
                <h3 className="panel-title">Activity log</h3>
                {!detailLog && !detailLogError && <p className="muted">Loading activity…</p>}
                {detailLog?.length === 0 && <p className="muted">No activity recorded for this user.</p>}
                {detailLog && detailLog.length > 0 && (
                  <div className="user-log">
                    {detailLog.map((entry) => (
                      <div className="user-log-entry" key={entry.id}>
                        <strong>{entry.action}</strong>
                        <span>{when(entry.at)} · {entry.actor}</span>
                        {entry.target && <span className="muted">{entry.target}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="row modal-actions">
                <button className="btn" onClick={() => editUser(details)}><Icon name="edit" />Edit</button>
                <button className="btn" onClick={() => resetSecretFor(details)}><Icon name="reset" />Reset {details.role === "collector" ? "PIN" : "password"}</button>
                {details.locked && <button className="btn" onClick={() => {
                  void confirm(`Unlock ${details.full_name}? The account can sign in again.`).then((confirmed) => {
                    if (!confirmed) return;
                    void post(`/admin/users/${details.id}/unlock`, "Account unlocked.").then((ok) => {
                      if (ok) setDetails(null);
                    });
                  });
                }}><Icon name="unlock" />Unlock</button>}
                <button className="btn" onClick={() => void toggleUser(details)}>
                  <Icon name={details.active ? "disable" : "unlock"} />{details.active ? "Disable" : "Enable"}
                </button>
                {details.id !== user.id && <button className="btn btn-danger" onClick={() => void deleteUser(details)}>
                  <Icon name="delete" />Delete
                </button>}
              </div>
            </section>
          </div>
        )}

        {tab === "users" && (
          <div className="split">
            <div className="content">
              <div className="card filters">
              <div className="search">
                <Icon name="search" />
                <input aria-label="Search name or username" placeholder="Search name or username..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Role: All</option>
                {Object.entries(ROLE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Status: All</option><option>Active</option><option>Disabled</option><option>Locked</option>
              </select>
            </div>
            <section className="card scroll flush">
              <FilterableTable className="log-table">
                <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Last login</th><th>Actions</th></tr></thead>
                <tbody>
                  {shown.map((u) => (
                    <tr key={u.id}>
                      <td>{u.full_name}</td><td>{u.username}</td><td>{ROLE_NAMES[u.role]}</td><td>{chip(statusOf(u))}</td>
                      <td>{u.last_login ? when(u.last_login) : "Never"}</td>
                      <td>
                        <div className="row small table-actions">
                          {accountActions(u)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </FilterableTable>
            </section>
            </div>
            <form className="card" onSubmit={addUser}>
                <h3 className="panel-title">Add user<Icon name="add" /></h3>
                <label>Full name<input ref={nameBox} placeholder="e.g. Dalitso Kachale" {...field("full_name")} required /></label>
                <label>Username (no spaces)<input placeholder="e.g. dkachale" {...field("username")} autoCapitalize="none" required /></label>
                <label>Role
                  <select {...field("role")}>
                    {Object.entries(ROLE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </label>
                <label>{collector ? "6-digit PIN" : "Password (10 characters or more)"}
                  <input type="password" autoComplete="new-password" {...field("secret")} required />
                </label>
                {collector && (
                  <>
                    <label>Phone number<input {...field("phone")} /></label>
                    <label>Markets (for example: Limbe, Queens)<input {...field("markets")} /></label>
                  </>
                )}
                <button className="btn btn-primary">Save user</button>
              </form>
          </div>
        )}

        {tab === "collectors" && (
          <>
            <div className="row">
              <button className={view === "records" ? "btn btn-primary" : "btn"} onClick={() => setView("records")}>Collector records</button>
              <button className={view === "requests" ? "btn btn-primary" : "btn"} onClick={() => setView("requests")}>Phone requests ({waiting})</button>
            </div>
            <section className="card scroll">
              {view === "records" ? (
                <FilterableTable className="log-table">
                  <thead><tr><th>Name</th><th>Phone number</th><th>Markets worked</th><th>Registered phone</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {users.filter((u) => u.role === "collector").map((u) => {
                      const phone = phones.find((p) => p.username === u.username && p.status === "approved");
                      return (
                        <tr key={u.id}>
                          <td>{u.full_name}</td><td>{u.phone}</td><td>{u.markets}</td>
                          <td className="wrap">{phone ? model(phone.label) : "None"}</td><td>{chip(statusOf(u))}</td>
                          <td><div className="row small table-actions">
                            {accountActions(u)}
                            {phone && <IconButton label={`Remove registered phone for ${u.full_name}`} name="reject" danger
                              onClick={() => removePhone(phone, "Remove")} />}
                          </div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </FilterableTable>
              ) : pending.length === 0 ? <p>No phones wait for approval.</p> : (
                <FilterableTable className="log-table">
                  <thead><tr><th>Collector</th><th>Phone model</th><th>Request date</th><th>Decision</th></tr></thead>
                  <tbody>
                    {pending.map((p) => (
                      <tr key={p.id}>
                        <td>{p.collector}</td><td className="wrap">{model(p.label)}</td><td>{when(p.requested_at)}</td>
                        <td><div className="row small table-actions">
                          <IconButton label={`Approve phone for ${p.collector}`} name="confirm" primary
                            onClick={async () => {
                            if (await confirm(`Approve the phone of ${p.collector}? It replaces the old phone.`)) void post(`/admin/devices/${p.id}/approve`, "Phone approved.");
                          }} />
                          <IconButton label={`Reject phone for ${p.collector}`} name="reject" danger
                            onClick={() => removePhone(p, "Reject")} />
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </FilterableTable>
              )}
            </section>
          </>
        )}

        {tab === "log" && <ActivityLog />}
    </Shell>
  );
}
