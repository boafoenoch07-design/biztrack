"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "forgot";

export default function LoginPage() {
  const [supabase] = useState(() => createClient());

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function switchMode(next: AuthMode) {
    setMode(next);
    setError("");
    setMessage("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (mode === "forgot") {
        const redirectTo = window.location.origin + "/settings#profile";
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo }
        );
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setMessage("Password reset link sent. Check your email inbox.");
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          window.location.assign("/dashboard");
        } else {
          setMessage("Account created! Check your email to confirm, then sign in.");
        }
        return;
      }

      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (signInData.user?.user_metadata?.avatar_url) {
        await supabase.auth.updateUser({ data: { avatar_url: "" } });
        await supabase.auth.refreshSession();
      }

      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-base font-bold text-white shadow-sm">
            BT
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              BizTrack
            </h1>
            <p className="text-xs text-zinc-500">
              Personal &amp; Business Finance
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        {mode !== "forgot" ? (
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={
                "rounded-lg py-2 text-sm font-semibold transition " +
                (mode === "signin"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900")
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={
                "rounded-lg py-2 text-sm font-semibold transition " +
                (mode === "signup"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900")
              }
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              Reset your password
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Enter your account email and we will send you a reset link.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-zinc-300 px-3.5 text-sm text-zinc-900 outline-none focus:border-emerald-500"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Password
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs font-medium text-emerald-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="h-11 w-full rounded-xl border border-zinc-300 px-3.5 pr-16 text-sm text-zinc-900 outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:text-zinc-800"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "forgot"
              ? "Send Reset Link"
              : mode === "signup"
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="mt-4 w-full text-center text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            Back to Sign In
          </button>
        )}

        <div className="mt-6 border-t border-zinc-100 pt-4 text-center text-xs text-zinc-500">
          <Link href="/privacy" className="underline hover:text-zinc-800">
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
