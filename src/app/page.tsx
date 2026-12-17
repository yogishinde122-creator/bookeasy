import Link from "next/link";

import { btn, btnGhost } from "@/components/ui";

const FEATURES = [
  ["Customers book in 30 seconds", "Pick a service, a time and enter a phone number. No app, no account."],
  ["No double bookings", "The database itself refuses two bookings for the same time, even if two people tap at once."],
  ["You stay in control", "Confirm, cancel or mark done from your phone. Set your own hours and services."],
];

export default function Home() {
  return (
    <main className="flex-1">
      <section className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-4 py-20 text-white">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-indigo-200">BookEasy</p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Online booking for salons, classes, clinics and shops</h1>
          <p className="mx-auto mt-4 max-w-xl text-indigo-100">Stop taking appointments on phone calls and notebooks. Give customers a link and let them book themselves.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/b/glow-salon" className="inline-flex items-center rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow hover:bg-indigo-50">Try the live demo</Link>
            <Link href="/signup" className="inline-flex items-center rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white hover:bg-white/10">Create your booking page</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-4xl gap-4 px-4 py-12 sm:grid-cols-3">
        {FEATURES.map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="font-bold">{t}</h2>
            <p className="mt-2 text-sm text-slate-500">{d}</p>
          </div>
        ))}
      </section>
      <footer className="pb-10 text-center text-sm text-slate-400">
        <Link className={`${btnGhost} mr-2`} href="/login">Owner login</Link>
        <Link className={btn} href="/signup">Get started</Link>
      </footer>
    </main>
  );
}
