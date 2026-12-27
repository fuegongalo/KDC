import { Icon } from "./Shell";

export type FileInfo = {
  id: number; kind: string; market: string; name: string; rows: number;
  uploaded_by: string; uploaded_at: string; replaced: boolean;
};

export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Blantyre" });
export const MARKETS = ["Blantyre", "Limbe"];

export function MarketInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label>Market
      <input list="markets" value={value} onChange={(e) => onChange(e.target.value)} required />
      <datalist id="markets">{MARKETS.map((m) => <option key={m} value={m} />)}</datalist>
    </label>
  );
}

export const Download = ({ file, iconOnly = false }: { file: FileInfo; iconOnly?: boolean }) => (
  <a className={iconOnly ? "download-icon" : "link"} href={`/api/files/${file.id}/download`} download
    aria-label={`Download ${file.name}`} title={`Download ${file.name}`}>
    {iconOnly ? <Icon name="download" /> : "Download"}
  </a>
);
