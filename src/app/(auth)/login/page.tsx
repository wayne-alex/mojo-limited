"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Lock, User as UserIcon, AlertCircle } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { AuthShell } from "@/components/auth-form";
import { Field, IconInput, PasswordInput } from "@/components/auth-fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import type { AuthResponse } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post<AuthResponse>("/api/auth/login/", {
        username: username.trim(),
        password,
      });
      setTokens(res.data.tokens);
      setUser(res.data.user);
      toast.success(`Welcome back, ${res.data.user.username}`);
      const role = res.data.user.role;
      router.replace(role === "admin" ? "/admin/dashboard" : `/${role}/dashboard`);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          New to Mojo?{" "}
          <Link className="font-medium text-primary hover:underline" href="/register">
            Create an account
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

        <Field label="Username" htmlFor="username">
          <IconInput
            id="username"
            icon={UserIcon}
            autoComplete="username"
            autoCapitalize="none"
            placeholder="your_username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <PasswordInput
            id="password"
            icon={Lock}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>

        <Button className="h-11 w-full rounded-xl text-[15px] font-semibold" disabled={loading} type="submit">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}