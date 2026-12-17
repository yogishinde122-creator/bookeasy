"use client";

import { useActionState } from "react";

import type { FormState } from "@/app/dashboard/actions";
import { addServiceAction, createBusinessAction, updateBusinessAction } from "@/app/dashboard/actions";
import { btn, ErrorText, input, label } from "@/components/ui";
import type { Business } from "@/db/schema";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const empty: FormState = {};

export function BusinessForm({ mode, biz }: { mode: "create" | "update"; biz?: Business }) {
  const [state, action, pending] = useActionState(mode === "create" ? createBusinessAction : updateBusinessAction, empty);
  const days = biz?.workingDays ?? [1, 2, 3, 4, 5, 6];
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className={label} htmlFor="name">Business name</label>
        <input id="name" name="name" required defaultValue={biz?.name} className={input} placeholder="Glow Salon" />
      </div>
      {mode === "create" ? (
        <div>
          <label className={label} htmlFor="slug">Web address</label>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>/b/</span>
            <input id="slug" name="slug" required pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]" className={input} placeholder="glow-salon" />
          </div>
          <p className="mt-1 text-xs text-slate-400">Lowercase letters, numbers and hyphens. Cannot be changed later.</p>
        </div>
      ) : (
        <input type="hidden" name="slug" value={biz?.slug} />
      )}
      <div>
        <label className={label} htmlFor="phone">Phone (shown to customers)</label>
        <input id="phone" name="phone" defaultValue={biz?.phone ?? ""} className={input} placeholder="98765 43210" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className={label} htmlFor="openTime">Opens</label>
          <input id="openTime" name="openTime" type="time" required defaultValue={biz?.openTime ?? "10:00"} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="closeTime">Closes</label>
          <input id="closeTime" name="closeTime" type="time" required defaultValue={biz?.closeTime ?? "19:00"} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="slotMinutes">Slot (min)</label>
          <input id="slotMinutes" name="slotMinutes" type="number" min={10} max={120} step={5} required defaultValue={biz?.slotMinutes ?? 30} className={input} />
        </div>
      </div>
      <fieldset>
        <legend className={label}>Working days</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => (
            <label key={d} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <input type="checkbox" name="workingDays" value={i} defaultChecked={days.includes(i)} /> {d}
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorText>{state.error}</ErrorText>
      {state.ok ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Saved.</p> : null}
      <button className={btn} disabled={pending}>{pending ? "Saving..." : mode === "create" ? "Create my booking page" : "Save changes"}</button>
    </form>
  );
}

export function ServiceForm() {
  const [state, action, pending] = useActionState(addServiceAction, empty);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_7rem_7rem_auto] sm:items-end">
      <div>
        <label className={label} htmlFor="sname">Service</label>
        <input id="sname" name="name" required className={input} placeholder="Haircut" />
      </div>
      <div>
        <label className={label} htmlFor="dur">Minutes</label>
        <input id="dur" name="durationMin" type="number" min={10} max={480} step={5} required defaultValue={30} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="price">Price (₹)</label>
        <input id="price" name="priceInr" type="number" min={0} required defaultValue={0} className={input} />
      </div>
      <button className={btn} disabled={pending}>{pending ? "Adding..." : "Add"}</button>
      <div className="sm:col-span-4"><ErrorText>{state.error}</ErrorText></div>
    </form>
  );
}
