/** Payment types and names. The transaction card is in TransactionModal.tsx. */
export type Payment = {
  id: number; client_id: number; name: string; group: string; amount: number; label: string; method: string;
  reference: string; receipt_book: string; receipt_number: string; collector: string; confirmed_at: string;
};
export const METHODS: Record<string, string> = {
  cash: "Cash", airtel_money: "Airtel Money", tnm_mpamba: "TNM Mpamba", bank_transfer: "Bank transfer",
};
