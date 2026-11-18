"use client";

import { CurrencyProvider } from "@/lib/currency";
import { WorkerShell } from "@/components/worker/worker-shell";

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  return (
    <CurrencyProvider>
      <WorkerShell>{children}</WorkerShell>
    </CurrencyProvider>
  );
}