/** Import summary (before and after start) and the imported client lists. */
import { useCallback, useEffect, useState } from "react";

import { api } from "../api/client";
import { METHODS, Payment } from "./PaymentCard";
import { IconButton } from "./Shell";
import { FilterableTable, useDialogs } from "../ui";

type Count = { file: string; accepted: number; rejected: number; review: number };
type Match = { kind: string; group: string; name: string; candidates: { target: string; label: string }[] };
type Problem = { file: string; status: string; row: number; name: string; reason: string; match: Match | null };
type Summary = { files: Count[]; warnings: string[]; problems: Problem[]; sections: Record<string, number> };
type Client = {
  id: number; section: string; loan_id: string; nid: string; name: string; group: string; mobile: string;
  balance: number; arrears: number; expected: number; confirm_amount: number; review_note: string; collector: string;
};

const SECTIONS = [["scheduled", "Scheduled today"], ["unscheduled", "Unscheduled"], ["arrears", "Arrears recovery"]];
const mwk = (tambala: number) => (tambala / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 });

function MatchPicker({ sessionId, match, onDone }: { sessionId: number; match: Match; onDone: () => void }) {
  const { confirm: ask, showAlert } = useDialogs();
  const [target, setTarget] = useState("");
  if (!match.candidates.length) return <span className="muted">No possible match. Check the file.</span>;

  const confirm = async () => {
    if (!await ask(`Link ${match.name} to the selected client? KDC uses this match again.`)) return;
    const { kind, group, name } = match;
    api(`/sessions/${sessionId}/matches`, "POST", { kind, group, name, target }).then(onDone)
      .catch((e) => void showAlert(e.message));
  };
  return (
    <div className="row">
      <select aria-label={`Match for ${match.name}`} value={target} onChange={(e) => setTarget(e.target.value)}>
        <option value="">Select the correct client</option>
        {match.candidates.map((c) => <option key={c.target} value={c.target}>{c.label}</option>)}
      </select>
      <span className="table-actions">
        <IconButton label={`Confirm match for ${match.name}`} name="confirm" primary disabled={!target} onClick={confirm} />
      </span>
    </div>
  );
}

export function ImportSummary({ sessionId, version, canMatch }: { sessionId: number; version: string; canMatch: boolean }) {
  const { showAlert } = useDialogs();
  const [saved, setSaved] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { setSummary(null); }, [sessionId, version]);

  useEffect(() => {
    setError("");
    api<Summary>(`/sessions/${sessionId}/summary`).then(setSummary).catch((e) => {
      setError(e.message);
      void showAlert(e.message);
    });
  }, [sessionId, version, saved, showAlert]);

  if (error) return null;
  if (!summary) return <p className="muted">Reading the files</p>;
  return (
    <div className="scroll">
      <h3>Import summary</h3>
      <FilterableTable>
        <thead><tr><th>File</th><th>Accepted</th><th>Rejected</th><th>Needs review</th></tr></thead>
        <tbody>
          {summary.files.map((f) => (
            <tr key={f.file}><td>{f.file}</td><td>{f.accepted}</td><td>{f.rejected}</td><td>{f.review}</td></tr>
          ))}
        </tbody>
      </FilterableTable>
      <p>{SECTIONS.map(([id, name]) => `${name}: ${summary.sections[id]}`).join(". ")}.</p>
      {summary.warnings.map((w) => <p key={w} className="chip chip-warn wrap-line">{w}</p>)}
      {summary.problems.length > 0 && (
        <FilterableTable>
          <thead><tr><th>File</th><th>Row</th><th>Client</th><th>Problem</th>{canMatch && <th>Match</th>}</tr></thead>
          <tbody>
            {summary.problems.map((p, i) => (
              <tr key={`${p.file}-${p.row}-${i}`}>
                <td>{p.file}</td><td>{p.row}</td><td>{p.name}</td><td>{p.reason}</td>
                {canMatch && <td>{p.match && <MatchPicker sessionId={sessionId} match={p.match} onDone={() => setSaved((n) => n + 1)} />}</td>}
              </tr>
            ))}
          </tbody>
        </FilterableTable>
      )}
    </div>
  );
}

export function SessionPayments({ sessionId }: { sessionId: number }) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api<Payment[]>(`/sessions/${sessionId}/payments`).then(setPayments).catch((e) => setError(e.message));
  }, [sessionId]);
  useEffect(load, [load]);

  return (
    <div className="scroll">
      <h3>Payments: {payments.length}, total {mwk(payments.reduce((sum, p) => sum + p.amount, 0) )} MWK</h3>
      <button className="btn" onClick={load}>Refresh payments</button>
      {error && <p className="error">{error}</p>}
      {payments.length > 0 && (
        <table>
          <thead><tr><th>Client</th><th>Group</th><th>Amount (MWK)</th><th>Method</th><th>Reference</th><th>Receipt</th><th>Collector</th></tr></thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.group}</td><td>{mwk(p.amount)}</td><td>{METHODS[p.method]}</td><td>{p.reference}</td>
                <td>{p.receipt_book}/{p.receipt_number}</td><td>{p.collector}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ClientLists({ sessionId }: { sessionId: number }) {
  const { confirm, showAlert } = useDialogs();
  const [clients, setClients] = useState<Client[]>([]);
  const [section, setSection] = useState("scheduled");
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    api<Client[]>(`/sessions/${sessionId}/clients`).then(setClients)
      .catch((e) => void showAlert(e.message));
  }, [sessionId, showAlert]);
  useEffect(() => { setClients([]); load(); }, [load]);

  async function release(c: Client) {
    if (!await confirm(`Release ${c.name} from ${c.collector}? Another collector can select this client.`, { danger: true })) return;
    api(`/collect/office/clients/${c.id}/claim`, "DELETE").then(load).catch((e) => void showAlert(e.message));
  }

  const shown = clients.filter((c) => c.section === section &&
    `${c.name} ${c.group}`.toLowerCase().includes(search.toLowerCase()));
  const arrears = section === "arrears";

  return (
    <div className="scroll">
      <div className="row">
        {SECTIONS.map(([id, name]) => (
          <button key={id} className={section === id ? "btn btn-primary" : "btn"} onClick={() => setSection(id)}>
            {name} ({clients.filter((c) => c.section === id).length})
          </button>
        ))}
        <button className="btn" onClick={load}>Refresh</button>
      </div>
      <label>Search name or group<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      <FilterableTable>
        <thead>
          <tr><th>Group</th><th>Client</th><th>Mobile</th><th>{arrears ? "In arrears" : "Balance"}</th>
            {section === "scheduled" && <th>Amount to confirm</th>}
            {!arrears && <th>Arrears</th>}<th>Note</th><th>Collector</th></tr>
        </thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c.id}>
              <td>{c.group}</td><td>{c.name}</td><td>{c.mobile}</td><td>{mwk(c.balance)}</td>
              {section === "scheduled" && <td>{mwk(c.confirm_amount)}</td>}
              {!arrears && <td>{mwk(c.arrears)}</td>}<td>{c.review_note}</td>
              <td>{c.collector && <div className="row small table-actions">{c.collector}
                <IconButton label={`Release ${c.name} from ${c.collector}`} name="release"
                  onClick={() => release(c)} /></div>}</td>
            </tr>
          ))}
        </tbody>
      </FilterableTable>
    </div>
  );
}
