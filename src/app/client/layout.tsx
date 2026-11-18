"use client";

import { CurrencyProvider } from "@/lib/currency";
import { ClientShell } from "@/components/client/client-shell";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <CurrencyProvider>
      <ClientShell>{children}</ClientShell>
    </CurrencyProvider>
  );
}