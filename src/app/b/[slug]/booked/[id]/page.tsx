import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, StatusBadge } from "@/components/ui";
import { getDb } from "@/db";
import { getBookingPublic } from "@/lib/bookings";
import { formatIST } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function BookedPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const row = await getBookingPublic(getDb(), slug, id);
  if (!row) notFound();
  const { biz, b, serviceName } = row;

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8">
      <Card className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">✓</div>
        <h1 className="text-2xl font-extrabold">Booking received</h1>
        <p className="mt-1 text-sm text-slate-500">{biz.name} will confirm shortly.</p>
        <dl className="mt-5 space-y-2 text-left text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Service</dt><dd className="font-medium">{serviceName}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">When</dt><dd className="font-medium">{formatIST(b.startsAt, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Name</dt><dd className="font-medium">{b.customerName}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><StatusBadge status={b.status} /></dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Reference</dt><dd className="font-mono text-xs">{b.id.slice(0, 8).toUpperCase()}</dd></div>
        </dl>
        {biz.phone ? <p className="mt-5 text-sm text-slate-500">Need to change it? Call {biz.phone}.</p> : null}
        <Link href={`/b/${slug}`} className="mt-5 inline-block text-sm font-semibold text-indigo-600">Book another</Link>
      </Card>
    </main>
  );
}
