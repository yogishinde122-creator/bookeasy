"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { btn, Card, ErrorText, input, label } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const res =
      mode === "signup"
        ? await authClient.signUp.email({ name: String(f.get("name")), email, password })
        : await authClient.signIn.email({ email, password });
    setBusy(false);
    if (res.error) {
      setError(res.error.message ?? "Something went wrong");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-12">
      <Card>
        <h1 className="mb-1 text-2xl font-extrabold">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
        <p className="mb-5 text-sm text-slate-500">{mode === "signup" ? "Set up online booking for your business." : "Log in to manage your bookings."}</p>
        <form onSubmit={onSubmit} className="space-y-3">
          {mode === "signup" ? (
            <div>
              <label className={label} htmlFor="name">Your name</label>
              <input id="name" name="name" required minLength={2} autoComplete="name" className={input} />
            </div>
          ) : null}
          <div>
            <label className={label} htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className={input} />
          </div>
          <div>
            <label className={label} htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} className={input} />
            {mode === "signup" ? <p className="mt-1 text-xs text-slate-400">At least 8 characters.</p> : null}
          </div>
          <ErrorText>{error}</ErrorText>
          <button className={`${btn} w-full`} disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}</button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          {mode === "signup" ? (<>Already have an account? <Link className="font-semibold text-indigo-600" href="/login">Log in</Link></>) : (<>New here? <Link className="font-semibold text-indigo-600" href="/signup">Create an account</Link></>)}
        </p>
      </Card>
    </main>
  );
}
