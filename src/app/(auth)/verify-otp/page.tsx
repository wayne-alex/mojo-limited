"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, MessageCircle } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { maskPhone } from "@/lib/phone";
import { AuthShell } from "@/components/auth-form";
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

  async function sendCode() {
    try {
      await api.post("/api/auth/otp/issue/", { purpose: "signup" });
      toast.success("Code sent via WhatsApp");
      setSent(true);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(extractError(err));
    }
  }

  useEffect(() => {
    if (user && !issued.current) {
      issued.current = true;
      sendCode();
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

  async function resend() {
    setError(null);
    try {
      await api.post("/api/auth/otp/resend/", { purpose: "signup" });
      toast.success("New code sent");
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(extractError(err));
    }
  }

  return (
    <AuthShell
      title="Verify your phone"
      subtitle={
        sent ? (
          <>
            Enter the 6-digit code we sent to <span className="font-medium text-foreground">{maskPhone(user?.phone)}</span> on WhatsApp.
          </>
        ) : (
          "Sending your code…"
        )
      }
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MessageCircle className="h-6 w-6" />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <OtpInput value={code} onChange={setCode} disabled={loading} />

        <Button
          className="h-11 w-full rounded-xl text-[15px] font-semibold"
          disabled={loading || code.length !== 6}
          type="submit"
        >
          {loading ? "Verifying…" : "Verify"}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={resend}
            disabled={cooldown > 0}
            className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => router.replace("/login")}
          >
            Skip for now
          </button>
        </div>
      </form>
    </AuthShell>
  );
}