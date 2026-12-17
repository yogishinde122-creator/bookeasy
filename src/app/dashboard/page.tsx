import { BusinessForm } from "@/components/forms";
import { Card, StatusBadge } from "@/components/ui";
import { getDb } from "@/db";
import { listUpcomingBookings } from "@/lib/bookings";
import { requireOwner } from "@/lib/session";
import { formatIST } from "@/lib/slots";
import { setStatusAction } from "./actions";

const NEXT_ACTIONS: Record<string, { status: string; text: string; danger?: boolean }[]> = {
  pending: [{ status: "confirmed", text: "Confirm" }, { status: "cancelled", text: "Cancel", danger: true }],
  confirmed: [{ status: "completed", text: "Mark done" }, { status: "cancelled", text: "Cancel", danger: true }],
  completed: [],
  cancelled: [],
};

export default async function DashboardPage() {
  const { biz } = await requireOwner();

  if (!biz) {
    return (
      <Card>
        <h1 className="mb-1 text-xl font-extrabold">Set up your booking page</h1>
        <p className="mb-5 text-sm text-slate-500">This takes one minute. You can change the hours later.</p>
        <BusinessForm mode="create" />
      </Card>
    );
  }

  const rows = await listUpcomingBookings(getDb(), biz.id);
  const waiting = rows.filter((r) => r.b.status === "pending").length;

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-extrabold">
        Upcoming bookings {waiting ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">{waiting} waiting</span> : null}
      </h1>
      {rows.length === 0 ? (
        <Card><p className="text-sm text-slate-500">No bookings yet. Share your booking link: <span className="font-mono">/b/{biz.slug}</span></p></Card>
      ) : null}
      {rows.map(({ b, serviceName }) => (
        <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">{b.customerName} <StatusBadge status={b.status} /></p>
            <p className="text-sm text-slate-500">
              {serviceName} · {formatIST(b.startsAt, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}
            </p>
            <a className="text-sm font-medium text-indigo-600" href={`tel:+91${b.customerPhone}`}>{b.customerPhone}</a>
          </div>
          <div className="flex gap-2">
            {NEXT_ACTIONS[b.status].map((a) => (
              <form action={setStatusAction} key={a.status}>
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="status" value={a.status} />
                <button className={`rounded-lg px-3 py-2 text-sm font-semibold ${a.danger ? "bg-red-50 text-red-700 hover:bg-red-100" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>{a.text}</button>
              </form>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
