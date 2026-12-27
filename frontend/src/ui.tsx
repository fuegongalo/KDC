import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type DialogOptions = { title?: string; minLength?: number; danger?: boolean };
type DialogRequest = {
  title: string;
  message: string;
  kind: "alert" | "confirm" | "prompt";
  minLength: number;
  danger: boolean;
  resolve: (value: string | boolean | null) => void;
};
type Dialogs = {
  showAlert: (message: string, options?: DialogOptions) => Promise<void>;
  confirm: (message: string, options?: DialogOptions) => Promise<boolean>;
  prompt: (message: string, options?: DialogOptions) => Promise<string | null>;
};

const DialogContext = createContext<Dialogs | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const dialog = queue[0] ?? null;
  const [value, setValue] = useState("");

  useEffect(() => { setValue(""); }, [dialog]);

  const open = useCallback((kind: DialogRequest["kind"], message: string, options: DialogOptions = {}) =>
    new Promise<string | boolean | null>((resolve) => {
      setQueue((current) => [...current, {
        kind,
        message,
        title: options.title ?? (kind === "confirm" ? "Please confirm" : kind === "prompt" ? "More information required" : "Notice"),
        minLength: options.minLength ?? 0,
        danger: options.danger ?? false,
        resolve,
      }]);
    }), []);

  const finish = useCallback((result: string | boolean | null) => {
    if (!dialog) return;
    const current = dialog;
    setQueue((previous) => previous.slice(1));
    current.resolve(result);
  }, [dialog]);

  useEffect(() => {
    if (!dialog) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dialog, finish]);

  const dialogs = useMemo<Dialogs>(() => ({
    showAlert: async (message, options) => { await open("alert", message, options); },
    confirm: async (message, options) => (await open("confirm", message, options)) === true,
    prompt: async (message, options) => {
      const result = await open("prompt", message, options);
      return typeof result === "string" ? result : null;
    },
  }), [open]);

  return (
    <DialogContext.Provider value={dialogs}>
      {children}
      {dialog && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) finish(null);
        }}>
          <section className="card modal modal-medium" role="dialog" aria-modal="true"
            aria-labelledby="app-dialog-title" aria-describedby="app-dialog-message">
            <div className="modal-heading"><h2 id="app-dialog-title">{dialog.title}</h2></div>
            <p id="app-dialog-message" className="dialog-message">{dialog.message}</p>
            {dialog.kind === "prompt" && (
              <label>Reason
                <input autoFocus value={value} onChange={(event) => setValue(event.target.value)} />
              </label>
            )}
            <div className="row modal-actions">
              <button autoFocus={dialog.kind !== "prompt"} className={dialog.danger ? "btn btn-warning" : "btn btn-primary"}
                disabled={dialog.kind === "prompt" && value.trim().length < dialog.minLength}
                onClick={() => finish(dialog.kind === "prompt" ? value.trim() : dialog.kind === "confirm")}>
                OK
              </button>
              <button className="btn" onClick={() => finish(null)}>Cancel</button>
            </div>
          </section>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialogs(): Dialogs {
  const dialogs = useContext(DialogContext);
  if (!dialogs) throw new Error("useDialogs must be used inside DialogProvider.");
  return dialogs;
}

export function FilterableTable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="table-component">
      <div className="scroll">
        <table className={className}>{children}</table>
      </div>
    </div>
  );
}
