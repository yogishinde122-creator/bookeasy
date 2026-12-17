import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { getBusinessByOwner } from "@/lib/bookings";
import { getAuth } from "@/lib/auth";

export async function getSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

/** For owner pages: redirects to /login when logged out. */
export async function requireOwner() {
  const session = await getSession();
  if (!session) redirect("/login");
  const biz = await getBusinessByOwner(getDb(), session.user.id);
  return { user: session.user, biz };
}
