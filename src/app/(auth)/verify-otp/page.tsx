"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { maskPhone } from "@/lib/phone";
import { AuthShell } from "@/components/auth-form";
import { FormError } from "@/components/auth-fields";
import { OtpInput } from "@/components/otp-input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";

const RESEND_SECONDS = 45;

export default function VerifyOtpPage() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const issued = useRef(false); // stops the double-send in React strict mode

  const goHome = useCallback(() => {
    const role = user?.role;
    if (!role) return router.replace("/login");
    router.replace(role === "admin" ? "/admin/dashboard" : `/${role}/dashboard`);
  }, [router, user?.role]);

  async function request(kind: "issue" | "resend") {
    setError(null);
    try {
      const res = await api.post(`/api/auth/otp/${kind}/`, { purpose: "signup" });
      // Debug aid: open the browser console to see exactly what the backend replied.
      console.info(`[otp] ${kind} ->`, res.status, res.data, "| number on account:", user?.phone);
      const msg = (res.data?.detail ?? res.data?.message) as string | undefined;
      toast.success(msg || (kind === "issue" ? "Code sent via WhatsApp" : "New code sent"));
      setSent(true);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      console.warn(`[otp] ${kind} failed`, err);
      setError(extractError(err));
    }
  }

  useEffect(() => {
    if (user && !issued.current) {
      issued.current = true;
      request("issue");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/api/auth/otp/verify/", { purpose: "signup", code });
      await refresh();
      toast.success("Phone verified");
      goHome();
    } catch (err) {
      setError(extractError(err));
      setCode("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Step 2 of 2"
      title="Verify your phone"
      subtitle={
        sent ? (
          <>
            We sent a 6-digit code to <span className="font-medium text-foreground">{maskPhone(user?.phone)}</span> on WhatsApp.
          </>
        ) : (
          "Sending your code…"
        )
      }
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        <FormError message={error} />

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <MessageCircle className="h-4 w-4" /> Check WhatsApp, not SMS. It can take up to a minute.
        </div>

        <OtpInput value={code} onChange={setCode} disabled={loading} />

        <Button className="h-10 w-full rounded-lg text-sm font-semibold" disabled={loading || code.length !== 6} type="submit">
          {loading ? "Verifying…" : "Verify"}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => request("resend")}
            disabled={cooldown > 0}
            className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
          <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => router.replace("/login")}>
            Skip for now
          </button>
        </div>
      </form>
    </AuthShell>
  );
}