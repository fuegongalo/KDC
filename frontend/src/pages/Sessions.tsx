import { FormEvent, useCallback, useEffect, useState } from "react";

import { api } from "../api/client";
import { ClientLists, ImportSummary, SessionPayments } from "./Import";
import { Icon, IconButton } from "./Shell";
import { Download, FileInfo, MarketInput, when } from "./files";
import { FilterableTable, useDialogs } from "../ui";

type Session = { id: number; market: string; date: string; status: string; cancel_reason: string; files: FileInfo[] };

const SLOTS = [
  ["loan_book", "Loan book"],
  ["batch", "Batch collection file"],
  ["schedule", "Schedule report"],
  ["arrears", "Arrears list"],
] as const;
const STATUS: Record<string, string> = { draft: "Waiting for files", open: "Started", cancelled: "Cancelled" };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Blantyre" });

export default function Sessions() {
  const { confirm, prompt, showAlert } = useDialogs();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [market, setMarket] = useState("");
  const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => setSessions(await api<Session[]>("/sessions")), []);
  useEffect(() => { load().catch((e) => void showAlert(e.message)); }, [load, showAlert]);
  useEffect(() => {
    if (openId === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [openId]);

  async function run(action: () => Promise<Session>, done: string) {
    setBusy(true);
    try {
      setOpenId((await action()).id);
      await load();
      void showAlert(done);
    } catch (e) {
      void showAlert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent) {
    event.preventDefault();
    void run(() => api<Session>("/sessions", "POST", { market, date }), "Session created. Upload the four files.");
  }

  const session = sessions.find((s) => s.id === openId);
  const latest = (kind: string) => session?.files.find((f) => f.kind === kind && !f.replaced);

  return (
    <>
      <div>
        <h2>Collection sessions</h2>
        <p className="muted">One session for each market and date.</p>
      </div>
      <form className="card" onSubmit={create}>
        <h3>New session</h3>
        <label>Collection date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <MarketInput value={market} onChange={setMarket} />
        <button className="btn btn-primary" disabled={busy}>Create session</button>
      </form>

      {session && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpenId(null);
        }}>
        <section className="card modal session-modal" role="dialog" aria-modal="true" aria-labelledby="session-details-title">
          <div className="modal-heading">
            <h2 id="session-details-title">{session.market}, {session.date}: {STATUS[session.status]}</h2>
            <button autoFocus type="button" className="btn icon-button" aria-label="Close session details" title="Close"
              onClick={() => setOpenId(null)}><Icon name="close" /></button>
          </div>
          <div className="slots">
            {SLOTS.map(([kind, name]) => {
              const file = latest(kind);
              return (
                <div className="slot" key={kind}>
                  <strong>{name}</strong>
                  {file ? (
                    <>
                      <span className="chip chip-ok">Uploaded</span>
                      <span className="wrap">{file.name}</span>
                      <span className="muted">{file.rows} client rows. {when(file.uploaded_at)} by {file.uploaded_by}.</span>
                      <Download file={file} />
                    </>
                  ) : <span className="chip chip-warn">No file</span>}
                  {session.status === "draft" && (
                    <input type="file" accept=".csv" aria-label={`Select the ${name}`} disabled={busy}
                      onChange={(e) => {
                        const chosen = e.target.files?.[0];
                        e.target.value = "";
                        if (chosen) void run(() => api<Session>(
                          `/sessions/${session.id}/files/${kind}?filename=${encodeURIComponent(chosen.name)}`,
                          "POST", chosen), `${name} saved.`);
                      }} />
                  )}
                </div>
              );
            })}
          </div>
          {session.status !== "cancelled" && SLOTS.every(([kind]) => latest(kind)) && (
            <ImportSummary sessionId={session.id} version={session.files.map((f) => f.id).join("-")}
              canMatch={session.status === "draft"} />
          )}
          {session.status === "open" && <SessionPayments sessionId={session.id} />}
          {session.status === "open" && <ClientLists sessionId={session.id} />}
          {session.status === "draft" && (
            <>
              <p className="muted">After the session starts, you cannot import files.</p>
              <button className="btn btn-primary" disabled={busy || SLOTS.some(([kind]) => !latest(kind))}
                onClick={async () => {
                  if (await confirm("Start the session? You cannot import files after this.")) void run(() => api<Session>(`/sessions/${session.id}/start`, "POST"), "Session started.");
                }}>
                Start session
              </button>
            </>
          )}
          {session.status !== "cancelled" && (
            <button className="btn btn-danger" disabled={busy} onClick={async () => {
              const reason = await prompt("Why do you cancel this session? (5 characters or more)", {
                title: "Cancel collection session",
                minLength: 5,
              });
              if (reason) void run(() => api<Session>(`/sessions/${session.id}/cancel`, "POST", { reason }), "Session cancelled.");
            }}>Cancel session</button>
          )}
          {session.cancel_reason && <p>Reason: {session.cancel_reason}</p>}
        </section>
        </div>
      )}

      <section className="card scroll">
        {sessions.length === 0 ? <p>No sessions yet.</p> : (
          <FilterableTable>
            <thead><tr><th>Date</th><th>Market</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td>{s.date}</td><td>{s.market}</td><td>{STATUS[s.status]}</td>
                  <td><div className="row small table-actions">
                    <IconButton label={`Open ${s.market} session for ${s.date}`} name="open"
                      onClick={() => setOpenId(s.id)} />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </FilterableTable>
        )}
      </section>
    </>
  );
}
