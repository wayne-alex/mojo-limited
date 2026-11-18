import { ArrowDownLeft, ArrowUpRight, RotateCcw, Ticket, Wallet, type LucideIcon } from "lucide-react";

export type TxKind = "earning" | "withdrawal" | "pass_purchase" | "bid_fee" | "refund" | "deposit";
export type TxStatus = "completed" | "pending" | "failed";

export interface Transaction {
  id: string;
  kind: TxKind;
  /** Always positive, in KES. Direction comes from `kind`. */
  amount: string;
  status: TxStatus;
  description: string;
  reference?: string;
  created_at: string;
}

export const TX_META: Record<TxKind, { label: string; credit: boolean; icon: LucideIcon }> = {
  earning: { label: "Job payment", credit: true, icon: ArrowDownLeft },
  refund: { label: "Refund", credit: true, icon: RotateCcw },
  deposit: { label: "Deposit", credit: true, icon: Wallet },
  withdrawal: { label: "Withdrawal", credit: false, icon: ArrowUpRight },
  pass_purchase: { label: "Passes", credit: false, icon: Ticket },
  bid_fee: { label: "Bid fee", credit: false, icon: Ticket },
};

const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

/** Sample data for previewing the UI (NEXT_PUBLIC_USE_MOCKS=1). */
export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: "1", kind: "earning", amount: "2500.00", status: "pending", description: "Blog posts about AI in Kenya", reference: "JOB-4821", created_at: ago(3) },
  { id: "2", kind: "withdrawal", amount: "1800.00", status: "completed", description: "M-Pesa to 0712 ••• 345", reference: "SGT2K9XJ1P", created_at: ago(27) },
  { id: "3", kind: "pass_purchase", amount: "200.00", status: "completed", description: "20 passes", reference: "PSK-77120", created_at: ago(30) },
  { id: "4", kind: "earning", amount: "950.00", status: "completed", description: "Product descriptions (12 items)", reference: "JOB-4710", created_at: ago(96) },
  { id: "5", kind: "withdrawal", amount: "600.00", status: "failed", description: "M-Pesa to 0712 ••• 345", reference: "—", created_at: ago(120) },
  { id: "6", kind: "refund", amount: "20.00", status: "completed", description: "Pass refund, job cancelled", reference: "RF-318", created_at: ago(200) },
];