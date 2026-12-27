import { useEffect, useState } from "react";

import { api } from "../api/client";

type Check = "loading" | "ok" | "error";

function useCheck(path: string): Check {
  const [state, setState] = useState<Check>("loading");
  useEffect(() => {
    api(path)
      .then(() => setState("ok"))
      .catch(() => setState("error"));
  }, [path]);
  return state;
}

function Chip({ state }: { state: Check }) {
  if (state === "loading") return <span className="chip chip-warn">Checking</span>;
  return state === "ok" ? <span className="chip chip-ok">OK</span> : <span className="chip chip-err">Not reachable</span>;
}

export default function Status() {
  const server = useCheck("/health");
  const database = useCheck("/health/db");
  return (
    <section className="card">
      <h2>System status</h2>
      <p className="muted">System check. The app, the server and the database must show OK.</p>
      <p>Server: <Chip state={server} /></p>
      <p>Database: <Chip state={database} /></p>
    </section>
  );
}
