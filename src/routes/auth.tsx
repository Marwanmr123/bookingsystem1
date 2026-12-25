import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/clinic-data";
import { errorMessage } from "@/lib/format";
import { useForceEnglish } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      ...pageHead("Staff sign in | Clinic", "Sign in to the clinic dashboard.").meta,
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  useForceEnglish();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const adminExists = useQuery({
    queryKey: ["admin-exists"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_exists");
      if (error) throw error;
      return data;
    },
  });
  const canCreateFirstAdmin = adminExists.data === false;

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  useEffect(() => {
    if (canCreateFirstAdmin) setMode("signup");
  }, [canCreateFirstAdmin]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/admin", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/admin", replace: true });
        else setNotice("Check your email and open the confirmation link, then sign in here.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If that email has an account, a link to set a new password is on its way.");
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === "signin" ? "Staff sign in" : mode === "signup" ? "Create the admin account" : "Reset your password";

  return (
    <div className="grid min-h-screen place-items-center bg-secondary px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-soft">
        <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">Clinic dashboard</p>
        <h1 className="mt-3 text-2xl font-semibold text-foreground">{title}</h1>
        {mode === "signup" && (
          <p className="mt-2 text-sm text-muted-foreground">
            No admin exists yet. The first account created here becomes the clinic admin.
          </p>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              className="mt-1.5 h-11"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          {mode !== "forgot" && (
            <div>
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="mt-1.5 h-11"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          )}
          {notice && (
            <p role="status" className="rounded-xl bg-success-soft p-3 text-sm font-medium text-success">
              {notice}
            </p>
          )}
          <Button type="submit" className="h-11 w-full" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "signin"
                ? "Sign in"
                : mode === "signup"
                  ? "Create account"
                  : "Send reset link"}
          </Button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          {mode === "signin" ? (
            <button type="button" className="cursor-pointer font-medium text-primary" onClick={() => setMode("forgot")}>
              Forgot password?
            </button>
          ) : (
            <button type="button" className="cursor-pointer font-medium text-primary" onClick={() => setMode("signin")}>
              Back to sign in
            </button>
          )}
          {mode === "signin" && canCreateFirstAdmin && (
            <button type="button" className="cursor-pointer font-medium text-primary" onClick={() => setMode("signup")}>
              Create the admin account
            </button>
          )}
          <Link to="/" className="text-muted-foreground hover:text-foreground">
            Back to website
          </Link>
        </div>
      </div>
    </div>
  );
}
