import { FormEvent, useState } from "react";

import { api, ApiError } from "../api/client";
import { useDialogs } from "../ui";
import AuthLayout, { digits, Field } from "./AuthLayout";

export default function Lock({ onUnlock, onSignOut }: { onUnlock: () => void; onSignOut: () => void }) {
  const { showAlert } = useDialogs();
  const [pin, setPin] = useState("");
  const [fieldError, setFieldError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFieldError(pin.length === 6 ? "" : "The PIN must have 6 digits.");
    if (pin.length !== 6) return;
    try {
      await api("/auth/unlock", "POST", { pin });
      onUnlock();
    } catch (e) {
      const { status, message } = e as ApiError;
      setPin("");
      // Another 401 than a wrong PIN means that the session ended.
      if (message.startsWith("Please sign in")) onSignOut();
      else void showAlert(status === 401 ? "Wrong PIN." : message, { title: "Unable to unlock" });
    }
  }

  return (
    <AuthLayout subtitle="Collector app locked">
      <form onSubmit={submit} noValidate>
        <Field label="PIN" secretField value={pin} error={fieldError} inputMode="numeric" autoFocus
          placeholder="Enter your 6-digit PIN" onChange={(e) => setPin(digits(e.target.value))} />
        <button className="btn btn-primary">Unlock</button>
        <button type="button" className="btn" onClick={onSignOut}>Sign out</button>
      </form>
    </AuthLayout>
  );
}
