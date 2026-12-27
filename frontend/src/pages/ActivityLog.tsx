/** Activity log (Stitch design). Read only. */
import { useEffect, useState } from "react";

import { api } from "../api/client";
import { useDialogs } from "../ui";
import { Icon } from "./Shell";

type Entry = { id: number; at: string; actor: string; name: string; role: string; action: string; target: string; device: string; ip: string };
const ROLES: Record<string, string> = { collector: "Collector", office: "Office staff", manager: "Management", admin: "Administrator" };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Blantyre" });
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Blantyre" });
const words = (action: string) => action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const tone = (action: string) => (/failed|locked|delete|removed/.test(action) ? "pill-err"
  : /login|approve|confirmed/.test(action) ? "pill-ok" : /edit|reset|cancel|release/.test(action) ? "pill-warn" : "");
const device = (agent: string) => agent.match(/Android [\d.]+; ([^);]+)/)?.[1]?.replace(/^K$/, "Android phone")
  ?? (agent.includes("Windows") ? "Web · Windows PC" : agent === "server" ? "Server" : "Web browser");

export default function ActivityLog() {
  const { showAlert } = useDialogs();
  const [day, setDay] = useState(today);
  const [person, setPerson] = useState("");
  const [action, setAction] = useState("");
  const [rows, setRows] = useState<Entry[]>([]);
  const [summary, setSummary] = useState({ logins: 0, failed: 0, locked: 0 });
  const [page, setPage] = useState(1);

  useEffect(() => {
    api<Entry[]>(`/admin/audit${day ? `?day=${day}` : ""}`).then(setRows).catch((e: Error) => void showAlert(e.message));
    api<typeof summary>("/admin/audit-summary").then(setSummary).catch(() => undefined);
  }, [day, showAlert]);

  const people = [...new Map(rows.map((r) => [r.actor, r.name])).entries()];
  const actions = [...new Set(rows.map((r) => r.action))].sort();
  const shown = rows.filter((r) => (!person || r.actor === person) && (!action || r.action === action));
  const pageSize = 11;
  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const paged = shown.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [day, person, action]);

  async function exportPdf() {
    try {
      const response = await fetch("/api/admin/audit/pdf", {
        method: "POST", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json", "X-KDC": "1" },
        body: JSON.stringify({ ids: shown.map((r) => r.id) }),
      });
      if (!response.ok) throw new Error("The export failed. Sign in again.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `kdc-activity-log-${day || "all"}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      void showAlert((e as Error).message);
    }
  }

  function exportCsv() {
    const header = ["Date and time", "User", "Role", "Action", "Details", "Device"];
    const csvRows = shown.map((row) => [
      when(row.at),
      row.name,
      ROLES[row.role] ?? "",
      words(row.action),
      row.target || "",
      device(row.device),
    ]);
    const csv = [header, ...csvRows].map((row) => row.map((value) =>
      `"${String(value).replace(/"/g, '""')}"`
    ).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `kdc-activity-log-${day || "all"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="head">
        <div>
          <h1>Activity log</h1>
          <p className="muted lock-note"><Icon name="unlock" />Nobody can edit or delete the log.</p>
        </div>
        <div className="activity-export-actions">
          <button className="btn" aria-label="Export the log as CSV" title="Export CSV"
            disabled={!shown.length} onClick={exportCsv}><Icon name="download" />Export</button>
          <button className="btn btn-primary" aria-label="Export the log as PDF" title="Export PDF"
            disabled={!shown.length} onClick={() => void exportPdf()}><Icon name="download" /></button>
        </div>
      </div>
      <div className="card log-filters">
        <input type="date" aria-label="Date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} />
        <select aria-label="User" value={person} onChange={(e) => setPerson(e.target.value)}>
          <option value="">User: All</option>
          {people.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select aria-label="Action type" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">Action type: All</option>
          {actions.map((a) => <option key={a} value={a}>{words(a)}</option>)}
        </select>
      </div>
      <div className="stats">
        <div className="card"><span>Logins today</span><strong className="ok">{summary.logins}</strong></div>
        <div className="card"><span>Failed logins today</span><strong className="warn">{summary.failed}</strong></div>
        <div className="card"><span>Locked accounts</span><strong className="err">{summary.locked}</strong></div>
      </div>
      <section className="card flush scroll">
        <table className="log-table">
          <thead><tr><th>Date and time</th><th>User</th><th>Role</th><th>Action</th><th>Details</th><th>Device</th></tr></thead>
          <tbody>
            {paged.map((r) => (
              <tr key={r.id}>
                <td>{when(r.at)}</td><td><b>{r.name}</b></td><td>{ROLES[r.role] ?? "—"}</td>
                <td><span className={`pill ${tone(r.action)}`}>{words(r.action)}</span></td>
                <td>{r.target || "—"}</td><td>{device(r.device)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="muted empty">No entries for these filters.</p>}
      </section>
      {shown.length > 0 && (
        <nav className="activity-pagination" aria-label="Activity log pages">
          <button type="button" className="btn" disabled={page === 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
          <span>Page {page} of {pageCount}</span>
          <button type="button" className="btn" disabled={page === pageCount}
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
        </nav>
      )}
    </>
  );
}
