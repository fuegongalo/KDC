import { useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

import { api, ApiError } from "./api/client";
import Admin from "./pages/Admin";
import Collect from "./pages/Collect";
import Lock from "./pages/Lock";
import Office from "./pages/Office";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Status from "./pages/Status";
import { useDialogs } from "./ui";

export type User = { id: number; username: string; full_name: string; role: string; phone: string; markets?: string; locked?: boolean };

const COLLECTOR_LOCK_MS = 3 * 60_000;
const STAFF_LOGOUT_MS = 20 * 60_000;
const PING_EVERY_MS = 30_000;

export default function App() {
  const { confirm } = useDialogs();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const lastUse = useRef(Date.now());
  const lastPing = useRef(Date.now());

  const refresh = useCallback(async () => {
    try {
      const me = await api<User>("/auth/me");
      setUser(me);
      setLocked(Boolean(me.locked));
    } catch (e) {
      if ((e as ApiError).status === 401) setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  const signOut = useCallback(async () => {
    await api("/auth/logout", "POST").catch(() => undefined);
    sessionStorage.clear();
    setUser(null);
    setLocked(false);
  }, []);

  const confirmSignOut = useCallback(async () => {
    if (await confirm("Log out of KDC? Unsaved work will not be kept.", { danger: true })) {
      await signOut();
    }
  }, [confirm, signOut]);

  useEffect(() => {
    void refresh();
    window.addEventListener("kdc-session", refresh);
    return () => window.removeEventListener("kdc-session", refresh);
  }, [refresh]);

  useEffect(() => {
    if (!user || locked) return;
    lastUse.current = Date.now();
    const collector = user.role === "collector";

    const check = () => {
      if (Date.now() - lastUse.current < (collector ? COLLECTOR_LOCK_MS : STAFF_LOGOUT_MS)) return false;
      if (collector) {
        setLocked(true);
        api("/auth/lock", "POST").catch(() => undefined);
      } else void signOut();
      return true;
    };
    const used = () => {
      if (check()) return;
      lastUse.current = Date.now();
      if (Date.now() - lastPing.current > PING_EVERY_MS) {
        lastPing.current = Date.now();
        api("/auth/activity", "POST").catch(() => void refresh());
      }
    };

    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((name) => window.addEventListener(name, used, true));
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 5000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, used, true));
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [user, locked, signOut, refresh]);

  let screen;
  if (!ready) screen = <p className="muted">Loading</p>;
  else if (!user) screen = <Login onLogin={(u) => { setUser(u); setLocked(false); }} />;
  else if (locked) screen = <Lock onUnlock={() => setLocked(false)} onSignOut={confirmSignOut} />;
  else {
    screen = (
      <Routes>
        <Route path="/status" element={<Status />} />
        <Route path="/" element={user.role === "admin" ? <Admin user={user} onSignOut={confirmSignOut} />
          : user.role !== "collector" ? <Office user={user} onSignOut={confirmSignOut} /> : <Collect user={user} onSignOut={confirmSignOut} />
        } />
        <Route path="*" element={<NotFound />} />
      </Routes>
    );
  }

  if (user && user.role !== "collector" && !locked) return <>{screen}</>;
  if (user && user.role === "collector" && !locked) return <>{screen}</>;
  if (ready && (!user || locked) && location.pathname !== "/status") return <>{screen}</>;

  return (
    <>
      <header className="shell-header">
        <strong>Kairos Digital Collections</strong>
        {user ? <button className="btn" onClick={() => void confirmSignOut()}>Sign out</button> : <span className="chip">v0.3</span>}
      </header>
      <main className="shell-main">
        <Routes>
          <Route path="/status" element={<Status />} />
          <Route path="*" element={screen} />
        </Routes>
      </main>
    </>
  );
}
