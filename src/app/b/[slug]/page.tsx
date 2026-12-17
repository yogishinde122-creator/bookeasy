import { notFound } from "next/navigation";

import { BookingWidget } from "@/components/booking-widget";
import { Card } from "@/components/ui";
import { getDb } from "@/db";
import { getBusinessBySlug, listActiveServices } from "@/lib/bookings";
import { addDays, istToday, MAX_DAYS_AHEAD } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const biz = await getBusinessBySlug(getDb(), slug);
  return { title: biz ? `Book at ${biz.name}` : "Not found" };
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const biz = await getBusinessBySlug(db, slug);
  if (!biz) notFound();
  const services = await listActiveServices(db, biz.id);
  const today = istToday(new Date());

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Book online</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{biz.name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Open {biz.openTime} - {biz.closeTime}{biz.phone ? ` · ${biz.phone}` : ""}
        </p>
      </header>
      <Card>
        <BookingWidget
          slug={biz.slug}
          minDate={today}
          maxDate={addDays(today, MAX_DAYS_AHEAD)}
          services={services.map((s) => ({ id: s.id, name: s.name, durationMin: s.durationMin, priceInr: s.priceInr }))}
        />
      </Card>
      <p className="mt-6 text-center text-xs text-slate-400">Powered by BookEasy</p>
    </main>
  );
}
