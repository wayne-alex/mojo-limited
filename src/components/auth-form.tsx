import Link from "next/link";
import { ReactNode } from "react";
import { Logo } from "@/components/logo";

const LEDGER = [
  { label: "Job payment", note: "Blog posts · approved", amount: "+ KES 2,500.00", credit: true },
  { label: "Withdrawal", note: "M-Pesa · completed", amount: "− KES 1,800.00", credit: false },
  { label: "Job payment", note: "Product copy · approved", amount: "+ KES 950.00", credit: true },
  { label: "Passes", note: "20 passes · Paystack", amount: "− KES 200.00", credit: false },
];

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Brand side */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#14121C] p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="h-9" />
          <span className="font-heading text-xl font-semibold tracking-tight">Mojo</span>
        </Link>

        <div className="max-w-md space-y-10">
          <div className="space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">Work marketplace · Kenya</p>
            <h2 className="font-heading text-[40px] font-semibold leading-[1.08] tracking-tight">
              Small jobs.
              <br />
              Paid properly.
            </h2>
            <p className="text-[15px] leading-relaxed text-white/60">
              Clients post work and fund it up front. Workers bid, deliver, and cash out to M-Pesa the moment it&apos;s approved.
            </p>
          </div>

          {/* Statement preview */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">Statement</p>
              <p className="text-[11px] text-white/35">Example</p>
            </div>
            <ul className="divide-y divide-white/10">
              {LEDGER.map((row, i) => (
                <li key={i} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="text-xs text-white/40">{row.note}</p>
                  </div>
                  <p className={`font-heading text-sm font-semibold tabular-nums ${row.credit ? "text-emerald-400" : "text-white/70"}`}>
                    {row.amount}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-white/35">Escrow-protected payments · KES, USD and EUR display · © {new Date().getFullYear()} Mojo</p>
      </aside>

      {/* Form side */}
      <main className="flex items-center justify-center bg-background px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <Link href="/" className="mb-10 flex items-center gap-2.5 lg:hidden">
            <Logo className="h-8" />
            <span className="font-heading text-lg font-semibold tracking-tight">Mojo</span>
          </Link>

          <div className="mb-8 space-y-2">
            {eyebrow && (
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</p>
            )}
            <h1 className="font-heading text-[30px] font-semibold leading-tight tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="mt-8 border-t pt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}