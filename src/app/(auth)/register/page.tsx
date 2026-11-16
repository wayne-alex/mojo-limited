"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircle, Lock, Mail, Phone, User as UserIcon } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { AuthShell } from "@/components/auth-form";
import { Field, IconInput, PasswordInput, PasswordStrength } from "@/components/auth-fields";
import { RolePicker } from "@/components/role-picker";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import type { AuthResponse } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [role, setRole] = useState<"worker" | "client">("worker");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (/^\d+$/.test(password)) {
      setError("Password can't be all numbers.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<AuthResponse>("/api/auth/register/", {
        role,
        username: username.trim(),
        password,
        phone: normalizePhone(phone),
        email: email.trim(),
      });
      setTokens(res.data.tokens);
      setUser(res.data.user);
      toast.success("Account created");
      router.replace("/verify-otp");
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join Mojo in under a minute."
      footer={
        <>
          Already registered?{" "}
          <Link className="font-medium text-primary hover:underline" href="/login">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <RolePicker value={role} onChange={setRole} />

        <Field label="Username" htmlFor="username">
          <IconInput
            id="username"
            icon={UserIcon}
            autoComplete="username"
            autoCapitalize="none"
            placeholder="pick a username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </Field>

        <Field label="Phone (WhatsApp)" htmlFor="phone" hint="We'll send your verification code here.">
          <IconInput
            id="phone"
            icon={Phone}
            type="tel"
            autoComplete="tel"
            placeholder="+2547XXXXXXXX or 07XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </Field>

        <Field label="Email (optional)" htmlFor="email">
          <IconInput
            id="email"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label="Password" htmlFor="password" hint="At least 8 characters, not all numbers.">
          <PasswordInput
            id="password"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          <PasswordStrength password={password} />
        </Field>

        <Button className="h-11 w-full rounded-xl text-[15px] font-semibold" disabled={loading} type="submit">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}