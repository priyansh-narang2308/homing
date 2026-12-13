import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sessionKey } from "@/hooks/use-session";
import { authClient } from "@/lib/auth";
import { cn } from "@/lib/utils";

type AuthMode = "signin" | "signup";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="currentColor">
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  );
}

export function AuthForm({ initialMode = "signin" }: { initialMode?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"email" | "google" | null>(null);

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorMessage(null);
  }

  async function onEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setPending("email");

    try {
      if (mode === "signup") {
        const trimmedName = name.trim() || email.trim().split("@")[0] || "User";
        const { data, error } = await authClient.signUp.email({
          name: trimmedName,
          email: email.trim(),
          password,
        });
        if (error) {
          const msg = error.message ?? "Sign-up failed";
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        if (data?.user) {
          await queryClient.invalidateQueries({ queryKey: sessionKey });
          toast.success("Account created");
          navigate(redirectTo, { replace: true });
        }
      } else {
        const { data, error } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (error) {
          const msg = error.message ?? "Invalid email or password";
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        if (data?.user) {
          await queryClient.invalidateQueries({ queryKey: sessionKey });
          navigate(redirectTo, { replace: true });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication request failed";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setPending(null);
    }
  }

  async function onGoogle() {
    setErrorMessage(null);
    setPending("google");
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/dashboard`,
      });
      if (error) {
        const msg = error.message ?? "Google sign-in failed";
        setErrorMessage(msg);
        toast.error(msg);
        setPending(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      setErrorMessage(msg);
      toast.error(msg);
      setPending(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm space-y-5">
      <div className="grid grid-cols-2 rounded-xl border border-cf-border bg-cf-bg-raised p-1">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={cn(
            "h-9 cursor-pointer rounded-lg text-sm font-medium transition-colors",
            mode === "signin"
              ? "bg-cf-fg/10 text-cf-fg-strong"
              : "text-cf-fg-muted hover:text-cf-fg-strong",
          )}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={cn(
            "h-9 cursor-pointer rounded-lg text-sm font-medium transition-colors",
            mode === "signup"
              ? "bg-cf-fg/10 text-cf-fg-strong"
              : "text-cf-fg-muted hover:text-cf-fg-strong",
          )}
        >
          Sign up
        </button>
      </div>

      <form onSubmit={onEmailSubmit} className="space-y-4">
        {mode === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="auth-name">Name</Label>
            <Input
              id="auth-name"
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={pending !== null}
              required
              className="h-10 rounded-xl border-cf-border bg-cf-bg-raised px-3 text-cf-fg-strong"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="auth-email">Email</Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={pending !== null}
            required
            className="h-10 rounded-xl border-cf-border bg-cf-bg-raised px-3 text-cf-fg-strong"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="auth-password">Password</Label>
          <Input
            id="auth-password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={pending !== null}
            required
            className="h-10 rounded-xl border-cf-border bg-cf-bg-raised px-3 text-cf-fg-strong"
          />
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-red-400">
            {errorMessage}
          </p>
        )}

        <Button
          type="submit"
          disabled={pending !== null}
          className="h-11 w-full cursor-pointer rounded-2xl bg-cf-cream font-semibold text-cf-ink hover:bg-cf-cream/90"
        >
          {pending === "email" && <Loader2 className="size-4 animate-spin" />}
          {mode === "signup" ? "Create account" : "Sign in with email"}
        </Button>
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-cf-border" />
        <span className="mx-3 text-xs uppercase tracking-wider text-cf-fg-muted">or</span>
        <div className="flex-grow border-t border-cf-border" />
      </div>

      <button
        type="button"
        onClick={onGoogle}
        disabled={pending !== null}
        className="glass inline-flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl px-5 text-sm font-semibold text-cf-fg-strong transition hover:border-cf-fg/15 disabled:cursor-not-allowed disabled:text-cf-fg-strong/50"
      >
        {pending === "google" ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>
    </div>
  );
}
