import { FormEvent, useState } from "react";

import { api, ApiError } from "../api/client";
import type { User } from "../App";
import { useDialogs } from "../ui";
import AuthLayout, { digits, Field } from "./AuthLayout";

const TYPES = [["collector", "Collector"], ["office", "Office staff"], ["manager", "Management"], ["admin", "Administrator"]] as const;
type Role = (typeof TYPES)[number][0];
type Errors = { username?: string; secret?: string; code?: string };

export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const { showAlert } = useDialogs();
  const [role, setRole] = useState<Role>("collector");
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const collector = role === "collector";
  const title = TYPES.find(([id]) => id === role)![1];

  function choose(next: Role) {
    setRole(next);
    setSecret("");
    setCode("");
    setErrors({});
  }

  function check(): Errors {
    const found: Errors = {};
    const name = username.trim();
    if (!name) found.username = "Type your username.";
    else if (!/^[A-Za-z0-9._-]{3,50}$/.test(name)) found.username = "Use 3 or more letters or numbers, with no spaces.";
    if (!secret) found.secret = collector ? "Type your PIN." : "Type your password.";
    else if (collector && secret.length !== 6) found.secret = "The PIN must have 6 digits.";
    if (!collector && code.length !== 6) found.code = "Type the 6-digit code from your authenticator app.";
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      onLogin(await api<User>("/auth/login", "POST", { username: username.trim(), secret, code, role }));
    } catch (e) {
      const { status, message } = e as ApiError;
      const wrong = collector ? "Wrong username or PIN." : "Wrong username, password or one-time code.";
      void showAlert(status === 401 ? wrong : status >= 500 ? "The server has a problem. Try again later." : message,
        { title: "Sign-in unsuccessful" });
      setSecret("");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout subtitle={`${title} sign in`}>
      <div className="types" role="group" aria-label="User type">
        {TYPES.map(([id, name]) => (
          <button key={id} type="button" className={id === role ? "on" : ""} aria-pressed={id === role} onClick={() => choose(id)}>
            {name}
          </button>
        ))}
      </div>
      <form onSubmit={submit} noValidate>
        <Field label="Username" value={username} error={errors.username} autoComplete="username" autoCapitalize="none"
          placeholder="Enter your username" onChange={(e) => setUsername(e.target.value)} />
        <Field key={role} label={collector ? "PIN" : "Password"} secretField value={secret} error={errors.secret}
          inputMode={collector ? "numeric" : "text"} autoComplete="current-password"
          placeholder={collector ? "Enter your 6-digit PIN" : "Enter your password"}
          onChange={(e) => setSecret(collector ? digits(e.target.value) : e.target.value)} />
        {!collector && (
          <Field label="One-time code" value={code} error={errors.code} inputMode="numeric" autoComplete="one-time-code"
            placeholder="6-digit code" onChange={(e) => setCode(digits(e.target.value))} />
        )}
        <button className="btn btn-primary" disabled={busy}>{busy ? "Please wait" : "Login"}</button>
      </form>
      <p className="help">Forgot your {collector ? "PIN" : "password"}? Contact your administrator.</p>
    </AuthLayout>
  );
}
