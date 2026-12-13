import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12 text-zinc-800">
      <h1 className="text-3xl font-bold text-zinc-900">BizTrack Privacy Policy</h1>
      <p className="mt-2 text-sm text-zinc-500">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-6">
        <section>
          <h2 className="text-base font-semibold text-zinc-900">1. Information We Collect</h2>
          <p className="mt-1">
            BizTrack collects your email address for account authentication and the financial
            records you choose to enter (transactions, budgets, savings goals, and debt records)
            across your personal and business environments.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-zinc-900">2. How Your Data Is Stored</h2>
          <p className="mt-1">
            Your records are stored securely in PostgreSQL via Supabase with Row Level Security
            (RLS) enabled, ensuring only your authenticated account can access or modify your data.
            We do not sell your data or use third-party advertising trackers.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-zinc-900">3. Data Deletion & Contact</h2>
          <p className="mt-1">
            You may delete individual financial records at any time inside the app. To request full
            account and data deletion, contact us at{" "}
            <span className="font-medium text-zinc-900">boafoenoch07@gmail.com</span>.
          </p>
        </section>
      </div>

      <div className="mt-10">
        <Link
          href="/login"
          className="text-sm font-medium text-zinc-900 underline hover:text-zinc-700"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
