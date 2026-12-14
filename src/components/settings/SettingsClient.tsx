"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CURRENCIES,
  DEFAULT_SETTINGS,
  applyAppearance,
  cacheSettings,
  parseSettings,
  readCachedSettings,
  type Settings,
} from "@/lib/settings";

type LoadState = "loading" | "signedout" | "ready";
type SaveState = "idle" | "saving" | "saved" | "error";

const inputClass =
  "h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-base text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

export default function SettingsClient() {
  const [supabase] = useState(() => createClient());

  const [load, setLoad] = useState<LoadState>("loading");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const nameRef = useRef("");
  const pending = useRef<{ name: string; settings: Settings } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const cached = readCachedSettings();
    settingsRef.current = cached;
    setSettings(cached);

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const user = data.user;
      if (!user) {
        setLoad("signedout");
        return;
      }
      const s = parseSettings(user.user_metadata?.settings);
      const name = typeof user.user_metadata?.display_name === "string" ? user.user_metadata.display_name : "";
      settingsRef.current = s;
      nameRef.current = name;
      setSettings(s);
      setDisplayName(name);
      setEmail(user.email ?? "");
      cacheSettings(s);
      applyAppearance(s);
      setLoad("ready");
    });

    return () => {
      active = false;
    };
  }, [supabase]);

  const flush = useCallback(async () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    setSaveState("saving");
    const { error } = await supabase.auth.updateUser({
      data: { display_name: p.name, settings: p.settings },
    });
    if (error) {
      pending.current ??= p;
      setSaveState("error");
    } else if (!pending.current) {
      setSaveState("saved");
    }
  }, [supabase]);

  useEffect(() => {
    return () => {
      clearTimeout(timer.current);
      void flush();
    };
  }, [flush]);

  const queueSave = useCallback(
    (name: string, next: Settings) => {
      pending.current = { name, settings: next };
      setSaveState("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 700);
    },
    [flush],
  );

  function updateSettings(patch: Partial<Settings>) {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    cacheSettings(next);
    applyAppearance(next);
    queueSave(nameRef.current, next);
  }

  function updateName(value: string) {
    nameRef.current = value;
    setDisplayName(value);
    queueSave(value, settingsRef.current);
  }

  async function signOut() {
    clearTimeout(timer.current);
    await flush();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  if (load === "loading") {
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-6 pb-28">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      </main>
    );
  }

  if (load === "signedout") {
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-10 pb-28 text-center">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Sign in to manage your account and preferences.
        </p>
        <a
          href="/login"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-emerald-600 px-6 text-base font-medium text-white active:bg-emerald-700"
        >
          Go to sign in
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 pb-28">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <SaveStatus state={saveState} onRetry={() => void flush()} />
      </header>

      <div className="mt-6 space-y-6">
        <Section title="Profile & account">
          <Field label="Your name" htmlFor="display-name">
            <input
              id="display-name"
              className={inputClass}
              value={displayName}
              onChange={(e) => updateName(e.target.value)}
              maxLength={60}
              autoComplete="name"
              placeholder="Your name"
            />
          </Field>
          <Field label="Email" htmlFor="email" hint="Used to sign in.">
            <input id="email" className={inputClass} value={email} readOnly disabled />
          </Field>
          <PasswordForm />
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex h-12 w-full items-center justify-center rounded-xl border border-red-300 text-base font-medium text-red-600 active:bg-red-50 dark:border-red-900 dark:text-red-400 dark:active:bg-red-950"
          >
            Sign out
          </button>
        </Section>

        <Section title="Business preferences">
          <Field label="Business name" htmlFor="business-name" hint="Shown on your business reports.">
            <input
              id="business-name"
              className={inputClass}
              value={settings.businessName}
              onChange={(e) => updateSettings({ businessName: e.target.value })}
              maxLength={80}
              autoComplete="organization"
              placeholder="e.g. Northside Bakery"
            />
          </Field>
          <Field label="Currency" htmlFor="currency">
            <select
              id="currency"
              className={inputClass}
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value })}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date format" htmlFor="date-format">
            <select
              id="date-format"
              className={inputClass}
              value={settings.dateFormat}
              onChange={(e) => updateSettings({ dateFormat: e.target.value as Settings["dateFormat"] })}
            >
              <option value="MDY">Month / Day / Year</option>
              <option value="DMY">Day / Month / Year</option>
              <option value="YMD">Year-Month-Day</option>
            </select>
          </Field>
          <Field label="Open the app in">
            <Segmented
              label="Default environment"
              value={settings.defaultEnvironment}
              onChange={(v) => updateSettings({ defaultEnvironment: v })}
              options={[
                { value: "personal", label: "Personal" },
                { value: "business", label: "Business" },
              ]}
            />
          </Field>
        </Section>

        <Section title="Appearance">
          <Field label="Theme">
            <Segmented
              label="Theme"
              value={settings.theme}
              onChange={(v) => updateSettings({ theme: v })}
              options={[
                { value: "system", label: "System" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </Field>
          <Field label="Text size">
            <Segmented
              label="Text size"
              value={settings.textSize}
              onChange={(v) => updateSettings({ textSize: v })}
              options={[
                { value: "default", label: "Default" },
                { value: "large", label: "Large" },
              ]}
            />
          </Field>
        </Section>

        <Section title="Notifications">
          <Toggle
            label="Budget alerts"
            description="When a category nears or passes its limit."
            checked={settings.notifyBudget}
            onChange={(v) => updateSettings({ notifyBudget: v })}
          />
          <Toggle
            label="Due date reminders"
            description="Before money you owe, or are owed, is due."
            checked={settings.notifyDue}
            onChange={(v) => updateSettings({ notifyDue: v })}
          />
          <Toggle
            label="Weekly summary"
            description="A recap of income and spending each week."
            checked={settings.notifyWeekly}
            onChange={(v) => updateSettings({ notifyWeekly: v })}
          />
        </Section>
      </div>
    </main>
  );
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  return (
    <div aria-live="polite" className="min-h-6 text-sm">
      {state === "saving" && <span className="text-zinc-500">Saving...</span>}
      {state === "saved" && <span className="text-emerald-600 dark:text-emerald-400">Saved</span>}
      {state === "error" && (
        <button type="button" onClick={onRetry} className="font-medium text-red-600 underline dark:text-red-400">
          Could not save - Retry
        </button>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h2>
      <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        {children}
      </div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-base font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{hint}</p>}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900"
      style={{ gridTemplateColumns: "repeat(" + options.length + ", minmax(0, 1fr))" }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={
              "h-11 rounded-lg text-base font-medium transition-colors " +
              (selected
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-zinc-600 active:bg-zinc-200 dark:text-zinc-400 dark:active:bg-zinc-800")
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center justify-between gap-4 text-left"
    >
      <span>
        <span className="block text-base font-medium">{label}</span>
        <span className="block text-sm text-zinc-500 dark:text-zinc-400">{description}</span>
      </span>
      <span
        className={
          "relative h-8 w-14 shrink-0 rounded-full transition-colors " +
          (checked ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700")
        }
      >
        <span
          className={
            "absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform " +
            (checked ? "translate-x-6" : "")
          }
        />
      </span>
    </button>
  );
}

function PasswordForm() {
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (password.length < 8) {
      setMessage({ kind: "error", text: "Use at least 8 characters." });
      return;
    }
    if (password !== confirm) {
      setMessage({ kind: "error", text: "Passwords do not match." });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage({ kind: "error", text: error.message });
      return;
    }
    setPassword("");
    setConfirm("");
    setOpen(false);
    setMessage({ kind: "ok", text: "Password updated." });
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setMessage(null);
            setOpen(true);
          }}
          className="flex h-12 w-full items-center justify-center rounded-xl border border-zinc-300 text-base font-medium active:bg-zinc-100 dark:border-zinc-700 dark:active:bg-zinc-900"
        >
          Change password
        </button>
        {message && <Message {...message} />}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
      <Field label="New password" htmlFor="new-password">
        <input
          id="new-password"
          type="password"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
        />
      </Field>
      <Field label="Confirm password" htmlFor="confirm-password">
        <input
          id="confirm-password"
          type="password"
          className={inputClass}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
      </Field>
      {message && <Message {...message} />}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setPassword("");
            setConfirm("");
            setMessage(null);
          }}
          className="h-12 rounded-xl border border-zinc-300 text-base font-medium dark:border-zinc-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="h-12 rounded-xl bg-emerald-600 text-base font-medium text-white active:bg-emerald-700 disabled:opacity-60"
        >
          {busy ? "Updating..." : "Update"}
        </button>
      </div>
    </form>
  );
}

function Message({ kind, text }: { kind: "ok" | "error"; text: string }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={
        "mt-2 text-sm " +
        (kind === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")
      }
    >
      {text}
    </p>
  );
}
