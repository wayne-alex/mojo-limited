"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Lock, User as UserIcon } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { AuthShell } from "@/components/auth-form";
import { Field, FormError, IconInput, PasswordInput } from "@/components/auth-fields";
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
      eyebrow="Sign in"
      title="Welcome back"
      subtitle="Pick up where you left off."
      footer={
        <>
          New to Mojo?{" "}
          <Link className="font-medium text-foreground underline underline-offset-4 hover:text-primary" href="/register">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        <FormError message={error} />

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
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>

        <Button className="h-10 w-full rounded-lg text-sm font-semibold" disabled={loading} type="submit">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}