import { FormEvent, useCallback, useEffect, useState } from "react";

import { api } from "../api/client";
import { Download, FileInfo, MarketInput, when } from "./files";
import { FilterableTable, useDialogs } from "../ui";

export default function Clients() {
  const { showAlert } = useDialogs();
  const [lists, setLists] = useState<FileInfo[]>([]);
  const [market, setMarket] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<FileInfo[]>("/master-lists").then(setLists).catch((e) => { void showAlert(e.message); });
  }, [showAlert]);
  useEffect(load, [load]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    const form = event.target as HTMLFormElement;
    setBusy(true);
    try {
      const query = new URLSearchParams({ market, filename: file.name });
      const saved = await api<FileInfo>(`/master-lists?${query}`, "POST", file);
      void showAlert(`Saved ${saved.rows} clients for ${saved.market}.`);
      form.reset();
      setFile(null);
      load();
    } catch (e) {
      void showAlert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div>
        <h2>Client list</h2>
        <p className="muted">Upload the master client list when you add new clients. KDC keeps each older file.</p>
      </div>
      <form className="card" onSubmit={upload}>
        <MarketInput value={market} onChange={setMarket} />
        <label>Master client list (.csv)
          <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
        </label>
        <button className="btn btn-primary" disabled={busy}>Upload list</button>
      </form>
      <section className="card scroll">
        {lists.length === 0 ? <p>No client list yet.</p> : (
          <FilterableTable className="log-table">
            <thead><tr><th>Market</th><th>File</th><th>Clients</th><th>Uploaded</th><th>By</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {lists.map((f) => (
                <tr key={f.id}>
                  <td>{f.market}</td><td className="wrap">{f.name}</td><td>{f.rows}</td><td>{when(f.uploaded_at)}</td>
                  <td>{f.uploaded_by}</td><td>{f.replaced ? "Old" : "Current"}</td><td><Download file={f} iconOnly /></td>
                </tr>
              ))}
            </tbody>
          </FilterableTable>
        )}
      </section>
    </>
  );
}
