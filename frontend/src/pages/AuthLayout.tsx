/** Shared design for the sign-in page and the lock page (Stitch design). */
import { InputHTMLAttributes, ReactNode, useState } from "react";

const Svg = ({ d }: { d: string }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const BANK = "M3 10l9-6 9 6z M5 10v8 M9.700 10v8 M14.300 10v8 M19 10v8 M3 20h18";
const EYE = "M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z M12 15a3 3 0 100-6 3 3 0 000 6z";

export default function AuthLayout({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <main className="auth">
      <header>
        <span className="auth-logo"><Svg d={BANK} /></span>
        <h1>Kairos Micro Credit Agency</h1>
        <p>{subtitle}</p>
      </header>
      <section className="card">{children}</section>
    </main>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; secretField?: boolean };

export function Field({ label, error, secretField, ...input }: FieldProps) {
  const [show, setShow] = useState(false);
  return (
    <label>{label}
      <span className="field">
        <input {...input} type={secretField && !show ? "password" : "text"} aria-invalid={Boolean(error)} />
        {secretField && (
          <button type="button" aria-label={show ? `Hide ${label}` : `Show ${label}`} aria-pressed={show} onClick={() => setShow(!show)}>
            <Svg d={show ? `${EYE} M4 4l16 16` : EYE} />
          </button>
        )}
      </span>
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export const digits = (value: string) => value.replace(/\D/g, "").slice(0, 6);
