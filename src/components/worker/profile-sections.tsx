"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";
import { normalizePhone, maskPhone } from "@/lib/phone";
import { CURRENCIES, useCurrency, type Currency } from "@/lib/currency";
import { deadlineText } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import { Field, PasswordInput, PasswordStrength } from "@/components/auth-fields";
import { OtpInput } from "@/components/otp-input";
import { TransactionList } from "@/components/worker/transaction-list";
import { KV, Notice, Panel, Tag } from "@/components/worker/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const input = "h-10 rounded-lg";

/* ------------------------------------------------------------------ */
/* Phone verification (uses the existing OTP endpoints)                */
/* ------------------------------------------------------------------ */
function VerifyPhone() {
  const { user, refresh } = useAuth();
  const [stage, setStage] = useState<"idle" | "code">("idle");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!user) return null;

  if (user.is_verified) {
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-emerald-500/5 px-4 py-3 text-sm">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span>
          <span className="font-medium">{maskPhone(user.phone)}</span> is verified.
        </span>
      </div>
    );
  }

  async function send(resend = false) {
    setBusy(true);
    try {
      await api.post(resend ? "/api/auth/otp/resend/" : "/api/auth/otp/issue/", { purpose: "signup" });
      toast.success("Code sent via WhatsApp");
      setStage("code");
      setCooldown(45);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/api/auth/otp/verify/", { purpose: "signup", code });
      await refresh();
      toast.success("Phone verified");
      setStage("idle");
      setCode("");
    } catch (err) {
      toast.error(extractError(err));
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Notice tone="warning" icon={ShieldAlert} title="Phone not verified">
        Verify {maskPhone(user.phone)} to unlock withdrawals and protect your account.
      </Notice>
      {stage === "idle" ? (
        <Button onClick={() => send(false)} disabled={busy} className="h-10 rounded-lg font-semibold">
          {busy ? "Sending…" : "Send verification code"}
        </Button>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <OtpInput value={code} onChange={setCode} disabled={busy} />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={busy || code.length !== 6} className="h-10 rounded-lg font-semibold">
              {busy ? "Verifying…" : "Verify"}
            </Button>
            <button
              type="button"
              onClick={() => send(true)}
              disabled={cooldown > 0 || busy}
              className="text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Account                                                             */
/* ------------------------------------------------------------------ */
export function AccountSection() {
  const { user, refresh } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setUsername(user.username);
    setEmail(user.email ?? "");
    setPhone(user.phone);
  }, [user]);

  if (!user) return null;
  const phoneChanged = normalizePhone(phone) !== user.phone;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(ENDPOINTS.profile, { username: username.trim(), email: email.trim(), phone: normalizePhone(phone) });
      toast.success("Account updated");
      await refresh();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel title="Account details" description="Your sign-in and contact information.">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" htmlFor="username">
              <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} required className={input} />
            </Field>
            <Field label="Email" htmlFor="email">
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
            </Field>
          </div>
          <Field
            label="Phone (WhatsApp)"
            htmlFor="phone"
            hint={phoneChanged ? "Changing your number means you'll need to verify it again." : undefined}
          >
            <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required className={input} />
          </Field>
          <Button type="submit" disabled={saving} className="h-10 rounded-lg font-semibold">
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </Panel>

      <Panel title="Phone verification">
        <VerifyPhone />
      </Panel>

      <Panel title="Membership">
        <dl className="divide-y">
          <KV label="Member since" value={deadlineText(user.date_joined)} />
          <KV label="Account type" value={user.role === "client" ? "Client" : "Worker"} />
        </dl>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Security                                                            */
/* ------------------------------------------------------------------ */
export function SecuritySection() {
  const { logout } = useAuth();
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function change(e: React.FormEvent) {
    e.preventDefault();
    if (newPw !== confirm) return toast.error("The new passwords don't match.");
    if (/^\d+$/.test(newPw)) return toast.error("Password can't be all numbers.");
    setSaving(true);
    try {
      await api.post(ENDPOINTS.changePassword, { old_password: oldPw, new_password: newPw });
      toast.success("Password changed");
      setOldPw("");
      setNewPw("");
      setConfirm("");
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel title="Change password" description="Use at least 8 characters, not all numbers.">
        <form onSubmit={change} className="max-w-md space-y-4">
          <Field label="Current password" htmlFor="old">
            <PasswordInput id="old" icon={Lock} autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} required className={input} />
          </Field>
          <Field label="New password" htmlFor="new">
            <PasswordInput id="new" icon={Lock} autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={8} className={input} />
            <PasswordStrength password={newPw} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm">
            <PasswordInput id="confirm" icon={Lock} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className={input} />
          </Field>
          <Button type="submit" disabled={saving} className="h-10 rounded-lg font-semibold">
            {saving ? "Updating…" : "Update password"}
          </Button>
        </form>
      </Panel>

      <Panel title="Session">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Sign out of Mojo on this device.</p>
          <Button variant="outline" onClick={logout} className="h-10 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive">
            Log out
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Payouts / KYC                                                       */
/* ------------------------------------------------------------------ */
export function PayoutsSection() {
  const { user, refresh } = useAuth();
  const wp = user?.worker_profile;
  const [fullName, setFullName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [mpesa, setMpesa] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!wp) return;
    setFullName(wp.full_name ?? "");
    setIdNumber(wp.id_number ?? "");
    setMpesa(wp.mpesa_number ?? "");
  }, [wp]);

  const done = !!(wp?.full_name && wp?.id_number && wp?.mpesa_number);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(ENDPOINTS.profile, {
        full_name: fullName.trim(),
        id_number: idNumber.trim(),
        mpesa_number: normalizePhone(mpesa),
      });
      toast.success("Payout details saved");
      await refresh();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel
      title="Identity & payout details"
      description="Required before you can withdraw earnings."
      action={<Tag tone={done ? "success" : "warning"}>{done ? "KYC complete" : "Incomplete"}</Tag>}
    >
      <form onSubmit={save} className="space-y-4">
        <Field label="Full name (as on your ID)" htmlFor="full_name">
          <Input id="full_name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className={input} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ID number" htmlFor="id_number">
            <Input id="id_number" inputMode="numeric" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} required className={input} />
          </Field>
          <Field label="M-Pesa number" htmlFor="mpesa" hint="Payouts are sent here.">
            <Input id="mpesa" type="tel" value={mpesa} onChange={(e) => setMpesa(e.target.value)} placeholder="07XX XXX XXX" required className={input} />
          </Field>
        </div>
        <Button type="submit" disabled={saving} className="h-10 rounded-lg font-semibold">
          {saving ? "Saving…" : "Save details"}
        </Button>
      </form>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Preferences (default currency)                                      */
/* ------------------------------------------------------------------ */
export function PreferencesSection() {
  const { defaultCurrency, setDefaultCurrency, currency, rates, fmt } = useCurrency();

  const choose = (c: Currency) => {
    setDefaultCurrency(c);
    toast.success(`Default currency set to ${c}`);
  };

  return (
    <div className="space-y-6">
      <Panel title="Default currency" description="Amounts across Mojo are shown in this currency when you sign in.">
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
          {CURRENCIES.map((c) => {
            const active = defaultCurrency === c.code;
            return (
              <button
                key={c.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => choose(c.code)}
                className={cn(
                  "rounded-lg border p-4 text-left transition",
                  active ? "border-primary bg-primary/5" : "hover:border-foreground/30",
                )}
              >
                <p className="font-heading text-2xl font-semibold leading-none">{c.symbol}</p>
                <p className="mt-2 text-sm font-semibold">{c.code}</p>
                <p className="text-xs text-muted-foreground">{c.name}</p>
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          You can also switch temporarily using the currency button at the top of any page. Now showing:{" "}
          <span className="font-semibold text-foreground">{currency}</span>.
        </p>
      </Panel>

      <Panel title="How conversion works">
        <dl className="divide-y">
          <KV label="KES 1,000" value={`${fmt(1000, "USD")} · ${fmt(1000, "EUR")}`} />
          <KV label="1 USD" value={`KES ${rates.USD}`} />
          <KV label="1 EUR" value={`KES ${rates.EUR}`} />
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Conversion is for display only and uses indicative rates. Bids, balances, deposits and M-Pesa payouts are always
          processed in Kenyan shillings.
        </p>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */
export function TransactionsSection() {
  return (
    <Panel flush title="All transactions" description="Earnings, withdrawals and pass purchases.">
      <TransactionList />
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Business (clients)                                                  */
/* ------------------------------------------------------------------ */
export function BusinessSection() {
  const { user, refresh } = useAuth();
  const cp = user?.client_profile;
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(cp?.business_name ?? "");
  }, [cp]);

  if (!cp) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(ENDPOINTS.profile, { business_name: name.trim() });
      toast.success("Business details saved");
      await refresh();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Business details"
        description="Shown to workers on your jobs."
        action={<Tag tone={cp.is_verified ? "success" : "neutral"}>{cp.is_verified ? "Verified" : "Not verified"}</Tag>}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Business or display name" htmlFor="business_name">
            <Input id="business_name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </Field>
          <Button type="submit" disabled={saving} className="h-10 rounded-lg font-semibold">
            {saving ? "Saving…" : "Save"}
          </Button>
        </form>
      </Panel>

      <Panel title="Hiring activity">
        <dl className="divide-y">
          <KV label="Jobs posted" value={cp.jobs_posted} />
          <KV label="Average rating you give" value={Number(cp.avg_rating_given).toFixed(1)} />
          <KV label="Auto-approve deliveries" value={cp.auto_approved ? "On" : "Off"} />
        </dl>
      </Panel>
    </div>
  );
}