/** Desktop layout for staff: side menu, page header and content (Stitch design). */
import type { ReactNode } from "react";

import type { User } from "../App";

const PATHS = {
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  group: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z M2 20c0-3.5 3-6 7-6s7 2.500 7 6 M16 4.500a3.500 3.500 0 010 6.500 M18 14.500c2.500 .8 4 2.800 4 5.500",
  badge: "M4 5h16v15H4z M9 3v4h6V3 M8 16c.5-2 2-3 4-3s3.500 1 4 3 M12 11.500a1.500 1.500 0 100-.1",
  history: "M3 12a9 9 0 109-9 9 9 0 00-7 3.500 M3 3v4h4 M12 7v5l3 2",
  calendar: "M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4",
  contacts: "M5 3h14v18H5z M12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z M8 17c0-2 1.800-3 4-3s4 1 4 3",
  link: "M9 15l6-6 M10 6l1-1a4 4 0 016 6l-1 1 M14 18l-1 1a4 4 0 01-6-6l1-1",
  add: "M10 12a4 4 0 100-8 4 4 0 000 8z M3 20c0-3.500 3-6 7-6s7 2.500 7 6 M19 8v6 M16 11h6",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14z M16 16l5 5",
  logout: "M9 4H5v16h4 M15 8l4 4-4 4 M19 12H9",
  open: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M12 9a3 3 0 100 6 3 3 0 000-6z",
  edit: "M12 20h9 M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4z",
  disable: "M12 2a10 10 0 100 20 10 10 0 000-20z M5 5l14 14",
  reset: "M3 12a9 9 0 109-9 9 9 0 00-6 2.3L3 9 M3 4v5h5",
  unlock: "M7 11V7a5 5 0 019.8-1 M5 11h14v10H5z M12 15v2",
  delete: "M3 6h18 M8 6V4h8v2 M6 6l1 15h10l1-15 M10 11v6 M14 11v6",
  close: "M6 6l12 12 M18 6L6 18",
  confirm: "M5 12l4 4L19 6",
  reject: "M6 6l12 12 M18 6L6 18",
  release: "M14 3h7v7 M21 3l-9 9 M19 13v6H5V5h6",
  download: "M12 3v12 M7 10l5 5 5-5 M4 19v2h16v-2",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  payments: "M2 8h20 M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2z M12 11a2 2 0 100 4 2 2 0 000-4z",
  phone: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1z M11 18h2",
  bank: "M3 10l9-6 9 6z M5 10v8 M9.700 10v8 M14.300 10v8 M19 10v8 M3 20h18",
  profile: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c0-4 3.5-7 8-7s8 3 8 7",
  alert: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 7v6 M12 16.500v.5",
  info: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 11v5 M12 7h.01",
  back: "M19 12H5 M12 19l-7-7 7-7",
};
export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export function IconButton({ label, name, onClick, danger = false, disabled = false, primary = false }: {
  label: string;
  name: IconName;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button type="button" className={`btn icon-button${primary ? " btn-primary" : ""}${danger ? " btn-danger" : ""}`}
      aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon name={name} />
    </button>
  );
}

const ROLES: Record<string, string> = { admin: "Administrator", office: "Office staff", manager: "Management" };

type Props = {
  items: { id: string; label: string; icon: IconName }[];
  current: string;
  onSelect: (id: string) => void;
  user: User;
  onSignOut: () => void;
  children: ReactNode;
};

export default function Shell({ items, current, onSelect, user, onSignOut, children }: Props) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="logo"><Icon name="shield" /></span>Kairos Digital Collections</div>
        <nav>
          {items.map((i) => (
            <button key={i.id} className={i.id === current ? "nav on" : "nav"} onClick={() => onSelect(i.id)}>
              <Icon name={i.icon} />{i.label}
            </button>
          ))}
        </nav>
        <div className="who">
          <div className="who-details">
            <strong>{user.full_name}</strong>
            <span className="muted">{ROLES[user.role]}</span>
          </div>
          <button className="nav signout" aria-label="Sign out" title="Sign out" onClick={onSignOut}><Icon name="logout" /></button>
        </div>
      </aside>
      <main className="page">{children}</main>
    </div>
  );
}
