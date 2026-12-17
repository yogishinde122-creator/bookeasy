import Link from "next/link";

import { SignOutButton } from "@/components/sign-out";
import { requireOwner } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard - BookEasy" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, biz } = await requireOwner();
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">BookEasy</p>
          <p className="text-lg font-bold">{biz?.name ?? user.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {biz ? <Link className="text-sm font-semibold text-indigo-600" href={`/b/${biz.slug}`} target="_blank">Open booking page ↗</Link> : null}
          <SignOutButton />
        </div>
      </header>
      {biz ? (
        <nav className="mb-6 flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          {[["/dashboard", "Bookings"], ["/dashboard/services", "Services"], ["/dashboard/settings", "Settings"]].map(([href, text]) => (
            <Link key={href} href={href} className="flex-1 rounded-lg px-3 py-2 text-center text-slate-600 hover:bg-white hover:text-slate-900">{text}</Link>
          ))}
        </nav>
      ) : null}
      {children}
    </div>
  );
}
