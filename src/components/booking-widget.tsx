"use client";

import { useActionState, useEffect, useState, useTransition } from "react";

import { createBookingAction, getSlotsAction, type Slot } from "@/app/actions";
import { btn, Card, ErrorText, formatPrice, input, label } from "@/components/ui";

type Svc = { id: string; name: string; durationMin: number; priceInr: number };

export function BookingWidget({ slug, services, minDate, maxDate }: { slug: string; services: Svc[]; minDate: string; maxDate: string }) {
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(minDate);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [loading, startLoading] = useTransition();
  const [state, formAction, pending] = useActionState(createBookingAction, {});

  useEffect(() => {
    if (!serviceId || !date) return;
    let cancelled = false;
    startLoading(async () => {
      const res = await getSlotsAction(slug, serviceId, date);
      if (!cancelled) {
        setSlots(res);
        setStartsAt("");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug, serviceId, date, state]);

  if (services.length === 0) {
    return <Card>This business has not added any services yet.</Card>;
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="serviceId" value={serviceId} />
      <input type="hidden" name="startsAt" value={startsAt} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-500">1. Choose a service</h2>
        <div className="grid gap-2">
          {services.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setServiceId(s.id)}
              aria-pressed={serviceId === s.id}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                serviceId === s.id ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:border-indigo-200"
              }`}
            >
              <span>
                <span className="block font-medium">{s.name}</span>
                <span className="text-xs text-slate-500">{s.durationMin} min</span>
              </span>
              <span className="text-sm font-semibold">{formatPrice(s.priceInr)}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-500">2. Pick a date and time</h2>
        <input type="date" value={date} min={minDate} max={maxDate} onChange={(e) => e.target.value && setDate(e.target.value)} className={input} aria-label="Date" />
        <div className="mt-3 min-h-12">
          {loading && slots === null ? <p className="text-sm text-slate-500">Loading times...</p> : null}
          {slots && slots.length === 0 && !loading ? <p className="text-sm text-slate-500">No free times on this day. Try another date.</p> : null}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots?.map((s) => (
              <button
                type="button"
                key={s.iso}
                onClick={() => setStartsAt(s.iso)}
                aria-pressed={startsAt === s.iso}
                className={`rounded-lg border px-2 py-2 text-sm font-medium transition ${
                  startsAt === s.iso ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white hover:border-indigo-300"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-500">3. Your details</h2>
        <div className="space-y-3">
          <div>
            <label className={label} htmlFor="name">Name</label>
            <input id="name" name="name" required minLength={2} maxLength={60} autoComplete="name" className={input} />
          </div>
          <div>
            <label className={label} htmlFor="phone">Mobile number</label>
            <input id="phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="98765 43210" className={input} />
          </div>
        </div>
      </section>

      <ErrorText>{state.error}</ErrorText>
      <button type="submit" disabled={!startsAt || pending} className={`${btn} w-full`}>
        {pending ? "Booking..." : startsAt ? "Confirm booking" : "Select a time to continue"}
      </button>
    </form>
  );
}
