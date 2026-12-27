/** Saved matches. Remove a wrong match here. */
import { useCallback, useEffect, useState } from "react";

import { api } from "../api/client";
import { IconButton } from "./Shell";
import { FilterableTable, useDialogs } from "../ui";

type Match = { id: number; market: string; group: string; file_name: string; linked_to: string; confirmed_by: string };

export default function Matches() {
  const { confirm, showAlert } = useDialogs();
  const [matches, setMatches] = useState<Match[]>([]);
  const load = useCallback(() => {
    api<Match[]>("/matches").then(setMatches).catch((e) => { void showAlert(e.message); });
  }, [showAlert]);
  useEffect(load, [load]);

  return (
    <>
      <div>
        <h2>Saved matches</h2>
        <p className="muted">KDC uses these matches again. A removal applies to sessions that did not start.</p>
      </div>
      <section className="card scroll">
        {matches.length === 0 ? <p>No saved matches.</p> : (
          <FilterableTable className="log-table">
            <thead><tr><th>Market</th><th>Group</th><th>Name in file</th><th>Linked to</th><th>By</th><th></th></tr></thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <td>{m.market}</td><td>{m.group}</td><td>{m.file_name}</td><td>{m.linked_to}</td><td>{m.confirmed_by}</td>
                  <td><div className="row small table-actions">
                    <IconButton label={`Remove match for ${m.file_name}`} name="delete" danger
                      onClick={() => {
                        void confirm(`Remove the match for ${m.file_name}?`).then((ok) => {
                          if (ok) api(`/matches/${m.id}`, "DELETE").then(load).catch((e) => void showAlert(e.message));
                        });
                      }} />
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
