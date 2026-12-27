import { useState } from "react";

import type { User } from "../App";
import Clients from "./Clients";
import Matches from "./Matches";
import Sessions from "./Sessions";
import Shell from "./Shell";

const ITEMS = [
  { id: "sessions", label: "Sessions", icon: "calendar" },
  { id: "clients", label: "Client list", icon: "contacts" },
  { id: "matches", label: "Saved matches", icon: "link" },
] as const;

export default function Office({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [tab, setTab] = useState("sessions");
  return (
    <Shell items={[...ITEMS]} current={tab} onSelect={setTab} user={user} onSignOut={onSignOut}>
      {tab === "sessions" ? <Sessions /> : tab === "clients" ? <Clients /> : <Matches />}
    </Shell>
  );
}
