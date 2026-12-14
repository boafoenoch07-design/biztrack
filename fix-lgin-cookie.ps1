@'
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    if (isSignUp) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      setLoading(false);

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setMessage("Account created! Check your email to confirm, then sign in.");
      }
    } else {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setLoading(false);
        setError(signInError.message);
        return;
      }

      if (signInData.user?.user_metadata?.avatar_url) {
        await supabase.auth.updateUser({ data: { avatar_url: null } });
      }

      setLoading(false);
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-zinc-900">
          {isSignUp ? "Create BizTrack Account" : "Sign in to BizTrack"}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {isSignUp
            ? "Start tracking your personal and business finances."
            : "Enter your email and password to continue."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
          />

          {error && <p className="text-sm text-rose-600">{error}</p>}
          {message && <p className="text-sm text-emerald-600">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError("");
            setMessage("");
          }}
          className="mt-4 w-full text-center text-sm text-zinc-600 hover:text-zinc-900"
        >
          {isSignUp
            ? "Already have an account? Sign in"
            : "Need an account? Sign up"}
        </button>

        <p className="mt-4 text-center text-xs text-zinc-500">
          <a href="/privacy" className="underline hover:text-zinc-800">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
'@ | Set-Content -Path "src/app/login/page.tsx" -Encoding UTF8

Remove-Item fix-login-cookie.ps1 -ErrorAction SilentlyContinue
npm run build
git add .
git commit -m "Clear leftover avatar_url metadata on login"
git push