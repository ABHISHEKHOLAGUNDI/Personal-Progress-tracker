"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Cloud, Lock, Mail, Terminal } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { usePersonalOS } from "@/lib/data/os-store";
import { Badge, Button, Card, Input, PageHeader } from "@/components/ui/primitives";

export default function AuthPage() {
  const router = useRouter();
  const { user, signOut, showToast, refreshFromCloud } = usePersonalOS();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  const allowedEmail = process.env.NEXT_PUBLIC_ALLOWED_OWNER_EMAIL?.trim().toLowerCase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("Supabase environment variables are not configured.", "error");
      return;
    }

    if (allowedEmail && email.trim().toLowerCase() !== allowedEmail) {
      showToast("Access restricted to the configured Personal OS owner email.", "error");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await refreshFromCloud();
        showToast("Signed in to Personal OS", "success");
        router.push("/");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName || "Personal OS Owner" } },
        });
        if (error) throw error;
        showToast("Account created! Check email confirmation if enabled, or sign in.", "success");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleMagicLink = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email) {
      showToast("Enter your email address first", "error");
      return;
    }
    if (allowedEmail && email.trim().toLowerCase() !== allowedEmail) {
      showToast("Access restricted to the configured Personal OS owner email.", "error");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      showToast("Magic sign-in link sent to your email", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to send magic link", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6 py-6">
      <PageHeader
        title="Supabase Cloud Authentication"
        subtitle="Private single-user access for your PERSONAL OS workspace"
      />

      {!configured ? (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="warning">Local Mode Active</Badge>
          </div>
          <h2 className="text-base font-semibold">Supabase Not Connected Yet</h2>
          <p className="text-xs text-secondary leading-relaxed">
            Your workspace is currently persisting locally in your browser so you can use every module immediately. To enable Supabase cloud persistence & authentication on Vercel, add these environment variables to{" "}
            <code className="font-mono text-accent">.env.local</code> and your Vercel Project Settings:
          </p>
          <pre className="rounded-lg border border-subtle bg-surface-2 p-3 text-[11px] font-mono text-secondary overflow-x-auto">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_ALLOWED_OWNER_EMAIL=you@example.com`}
          </pre>
        </Card>
      ) : user ? (
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-muted text-accent">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold">{user.email}</div>
              <div className="text-xs text-muted">Authenticated via Supabase Auth</div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push("/")}>Go to Overview</Button>
            <Button variant="danger" onClick={signOut}>
              Sign Out
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">
                {mode === "signin" ? "Sign In" : "Create Personal Account"}
              </span>
            </div>
            <div className="flex gap-1 rounded-lg bg-surface-2 p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  mode === "signin" ? "bg-accent font-semibold" : "text-secondary"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  mode === "signup" ? "bg-accent font-semibold" : "text-secondary"
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Abhishek"
              />
            )}
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Button type="submit" className="w-full" disabled={busy}>
              <Lock className="h-3.5 w-3.5" />
              {busy
                ? "Authenticating..."
                : mode === "signin"
                ? "Sign In with Password"
                : "Create Account"}
            </Button>
          </form>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-subtle" />
            <span className="mx-3 text-[10px] uppercase tracking-widest text-muted">
              or
            </span>
            <div className="flex-grow border-t border-subtle" />
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={busy}
            onClick={handleMagicLink}
          >
            <Mail className="h-3.5 w-3.5" />
            Send Magic Link
          </Button>
        </Card>
      )}
    </div>
  );
}
