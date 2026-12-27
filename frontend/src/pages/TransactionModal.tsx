/** Transaction card (Stitch: cash payment and arrears payment). Records only money that arrived. */
import { FormEvent, useCallback, useEffect, useState } from "react";

import { api } from "../api/client";
import { useDialogs } from "../ui";
import { METHODS } from "./PaymentCard";
import { Icon, IconName } from "./Shell";

type Props = {
  client: {
    id: number; section: string; name: string; group: string; mobile: string; balance: number; paid: number;
    confirm_amount: number; loan_end: string; days_in_arrears: number | null;
  };
  market: string;
  book: string;
  collectionDate: string;
  onBook: (book: string) => void;
  onClose: () => void;
  onDone: (message: string) => void;
};

const METHOD_ICONS: Record<string, IconName> = { cash: "payments", airtel_money: "phone", tnm_mpamba: "phone", bank_transfer: "bank" };
const mwk = (tambala: number) => `MWK ${(tambala / 100).toLocaleString("en-GB")}`;

export default function TransactionModal({ client, market, book, collectionDate, onBook, onClose, onDone }: Props) {
  const { confirm, showAlert } = useDialogs();
  const arrears = client.section === "arrears";
  const left = client.balance - client.paid;
  const expected = client.section === "scheduled" ? Math.max(0, Math.min(client.confirm_amount - client.paid, left)) : 0;
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"expected" | "enter">("enter");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [sender, setSender] = useState("");
  const [number, setNumber] = useState("");
  const [delivery, setDelivery] = useState("delivered");
  const [busy, setBusy] = useState(false);
  const tambala = Math.round(Number(amount) * 100);
  const tooHigh = tambala > left;
  const digital = method !== "cash";

  const close = useCallback(() => onClose(), [onClose]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  async function send(path: string, body: unknown, message: string) {
    setBusy(true);
    try {
      await api(`/collect/clients/${client.id}/${path}`, "POST", body);
      onDone(message);
    } catch (e) {
      await showAlert((e as Error).message);
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!tambala || tambala <= 0 || tooHigh) return;
    if (digital && (!reference.trim() || !sender.trim())) return void showAlert("Type the transaction reference and the sender.");
    if (!book.trim() || !number.trim()) return void showAlert("Type the receipt book and the receipt number.");
    if (!await confirm(`Record ${mwk(tambala)} by ${METHODS[method]} from ${client.name}, receipt ${book}/${number}? You cannot change it.`)) return;
    await send("payments", {
      amount: tambala, method, reference, sender, receipt_book: book, receipt_number: number,
      receipt_date: collectionDate, receipt_status: delivery,
    }, `Payment of ${mwk(tambala)} from ${client.name} is saved.`);
  }

  async function notPaid() {
    if (await confirm(`Record that ${client.name} did not pay? No receipt is made.`, { danger: true })) {
      await send("not-paid", undefined, `${client.name}: not paid.`);
    }
  }

  const amountField = (
    <label className="transaction-amount-input">
      <span className={arrears ? "sr-only" : undefined}>MWK</span>
      <input type="text" inputMode="decimal" aria-label="Amount received (MWK)" placeholder="Enter amount" value={amount}
        onChange={(event) => {
          const [whole, ...fraction] = event.target.value.replace(/[^\d.]/g, "").split(".");
          setAmount(fraction.length ? `${whole}.${fraction.join("").slice(0, 2)}` : whole);
          setMode("enter");
        }} />
    </label>
  );

  return (
    <div className="transaction-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="transaction-modal" role="dialog" aria-modal="true" aria-label="Transaction card" onSubmit={submit} noValidate>
        <header className="transaction-header">
          <button type="button" className="transaction-back" aria-label="Back to collection list" onClick={onClose}><Icon name="back" /></button>
          <div>
            <h2>{arrears ? "Arrears payment" : "Transaction card"}</h2>
            {!arrears && <p>{METHODS[method]} payment</p>}
          </div>
          {arrears && <span className="pill pill-arrears">Arrears payment</span>}
        </header>

        <main className="transaction-content">
          <section className="transaction-summary">
            <div className="transaction-title-row">
              <div className="transaction-client">
                <h3>{client.name}</h3>
                <p>{client.group} · {market}</p>
                {arrears && <p>{client.mobile}</p>}
              </div>
              {arrears && <span className="pill pill-warn">Collect now</span>}
            </div>
            {arrears ? (
              <>
                <div className="transaction-facts">
                  <div><span>Loan end date</span><b>{client.loan_end || "Not known"}</b></div>
                  <div><span>Days in arrears</span><b className="warn">{client.days_in_arrears ?? "Not known"}</b></div>
                </div>
                <div className="transaction-outstanding"><span>Outstanding arrears</span><strong>{mwk(left)}</strong></div>
              </>
            ) : (
              <div className="transaction-balance">
                <span>Expected payment</span>
                <strong>{expected ? mwk(expected) : "—"}</strong>
                <div><span>Loan balance</span><b>{mwk(left)}</b></div>
              </div>
            )}
          </section>

          {!arrears && (
            <div className="transaction-choices">
              <button type="button" className="choice wide primary" disabled={!expected}
                onClick={() => { setAmount(String(expected / 100)); setMode("expected"); }}>Paid as expected</button>
              <button type="button" className={mode === "enter" ? "choice outlined" : "choice"} aria-pressed={mode === "enter"}
                onClick={() => setMode("enter")}>Enter amount</button>
              <button type="button" className="choice" disabled={busy || client.paid > 0} onClick={() => void notPaid()}>Not paid</button>
            </div>
          )}
          <section className={`transaction-money${tooHigh ? " invalid" : ""}`}>
            {arrears && <h3>Amount received (MWK)</h3>}
            {amountField}
            {tooHigh && <p className="banner" role="alert"><Icon name="alert" />The amount is above the loan balance.</p>}
          </section>

          <section className="transaction-method">
            <h3>Payment method</h3>
            <div className="transaction-method-options">
              {Object.entries(METHODS).map(([id, name]) => (
                <button key={id} type="button" aria-pressed={method === id} className={method === id ? "selected" : ""}
                  onClick={() => setMethod(id)}>
                  {(arrears || id === "cash") && <Icon name={METHOD_ICONS[id]} />}
                  {id === "tnm_mpamba" ? "Mpamba" : id === "bank_transfer" ? "Bank" : name}
                </button>
              ))}
            </div>
          </section>

          <section className="transaction-receipt">
            <h3>{arrears ? "Receipt details" : "Receipt"}</h3>
            {digital && (
              <>
                <label>Transaction reference<input value={reference} onChange={(e) => setReference(e.target.value)} /></label>
                <label>Sender number or name<input value={sender} onChange={(e) => setSender(e.target.value)} /></label>
              </>
            )}
            <div className="transaction-receipt-grid">
              <label>Receipt book<input value={book} onChange={(e) => onBook(e.target.value)} /></label>
              <label>Receipt number<input inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} /></label>
            </div>
            <label>Delivery status
              <select value={delivery} onChange={(e) => setDelivery(e.target.value)}>
                <option value="delivered">Issued and delivered</option>
                <option value="awaiting_collection">Issued, awaiting collection</option>
                <option value="pending_issue">Pending issue</option>
              </select>
            </label>
          </section>

          <div className="transaction-actions">
            <button type="button" className="btn" disabled={busy} onClick={onClose}>Cancel</button>
            <button className="transaction-confirm" type="submit" disabled={busy || !tambala || tooHigh || left <= 0}>
              <Icon name="confirm" />Confirm payment
            </button>
          </div>
        </main>
      </form>
    </div>
  );
}
