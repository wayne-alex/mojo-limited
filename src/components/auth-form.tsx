import Link from "next/link";
import { ReactNode } from "react";
import { ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { Logo } from "@/components/logo";

const HIGHLIGHTS = [
  { icon: Zap, title: "Bid at your own price", text: "Pick jobs that match your skills and set what you're worth." },
  { icon: TrendingUp, title: "Level up to earn more", text: "Better ratings unlock higher-paying jobs and bigger budgets." },
  { icon: ShieldCheck, title: "Protected payments", text: "Funds are held safely and paid out straight to M-Pesa." },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#7A5CFF] via-[#6B4EFF] to-[#4A2FD8] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#FFB020]/20 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-3">
          <span className="rounded-2xl bg-white p-2 shadow-lg shadow-black/10">
            <Logo className="h-7" />
          </span>
          <span className="text-xl font-semibold tracking-tight">Mojo</span>
        </Link>

        <div className="relative max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-4xl font-bold leading-tight tracking-tight">
              Simple tasks.
              <br />
              Real money.
            </h2>
            <p className="text-base text-white/75">
              Kenya&apos;s marketplace for quick, trusted work. Post a job or pick one up in minutes.
            </p>
          </div>
          <ul className="space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 backdrop-blur">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-white/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} Mojo</p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center bg-background px-4 py-10 sm:px-8">
        <div className="w-full max-w-[420px] space-y-7">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <Logo className="h-9" />
            <span className="text-lg font-semibold tracking-tight">Mojo</span>
          </Link>

          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-7">{children}</div>

          {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}