"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";

type Role = "TENANT" | "LANDLORD" | "MERCHANT";

const ROLES: Array<{ value: Role; label: string; hint: string }> = [
  { value: "TENANT", label: "Tenant", hint: "Pay rent, earn points" },
  { value: "LANDLORD", label: "Landlord", hint: "Get rent on time" },
  { value: "MERCHANT", label: "Merchant", hint: "Reward nearby regulars" },
];

const ROLE_LABEL: Record<Role, string> = {
  TENANT: "tenant",
  LANDLORD: "landlord",
  MERCHANT: "merchant",
};

export function WaitlistForm() {
  const [role, setRole] = useState<Role>("TENANT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [area, setArea] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ message: string; name: string; email: string; role: Role } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role, area }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: { message?: string } }
        | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error?.message ?? "We couldn't save that just now. Please try again.");
      }
      setSuccess({
        message: data.message ?? "You're on the list. We'll be in touch soon.",
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="flex h-full flex-col justify-center rounded-[26px] bg-cream p-6 text-ink shadow-lift sm:p-8" role="status">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sage-soft text-sage-deep">
          <Check aria-hidden="true" className="h-7 w-7" strokeWidth={2.5} />
        </span>
        <p className="eyebrow mt-6 text-sage-deep">You&apos;re in line</p>
        <h3 className="display mt-2 text-3xl text-ink">Asante, {success.name.split(/\s+/)[0]}.</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">{success.message}</p>
        <div className="mt-6 rounded-2xl border border-sand bg-white/70 p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted">Joining as</span>
            <span className="font-bold capitalize text-ink">{ROLE_LABEL[success.role]}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-muted">Confirmation email</span>
            <span className="truncate font-bold text-ink">{success.email}</span>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
          <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
          Demo only — no marketing email or SMS is actually sent from this MVP.
        </p>
        <button
          type="button"
          className="btn btn-secondary mt-6 self-start"
          onClick={() => {
            setSuccess(null);
            setName("");
            setEmail("");
            setArea("");
            setError(null);
          }}
        >
          Add another person
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[26px] bg-cream p-5 text-ink shadow-lift sm:p-7" noValidate>
      <div>
        <p className="eyebrow text-maroon">Join the waitlist</p>
        <h3 className="display mt-2 text-[28px] text-ink sm:text-[32px]">Save your spot in the block.</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tell us who you are. We&apos;ll only use these details for early-access updates in this demo.
        </p>
      </div>

      <fieldset className="mt-6">
        <legend className="label">I&apos;m joining as a…</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="I'm joining as">
          {ROLES.map((item) => {
            const active = role === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(item.value)}
                className={cn(
                  "rounded-2xl border px-2.5 py-3 text-left transition",
                  active
                    ? "border-maroon bg-maroon text-cream shadow-[0_12px_24px_-16px_rgba(90,26,38,0.9)]"
                    : "border-sand bg-white/60 text-ink hover:border-maroon/30 hover:bg-white",
                )}
              >
                <span className="block text-[13px] font-extrabold sm:text-sm">{item.label}</span>
                <span
                  className={cn(
                    "mt-0.5 block text-[10px] font-semibold leading-tight",
                    active ? "text-cream/70" : "text-muted",
                  )}
                >
                  {item.hint}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="waitlist-name" className="label">
            Full name
          </label>
          <input
            id="waitlist-name"
            name="name"
            className="input"
            placeholder="Amina Wanjiku"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={80}
          />
        </div>
        <div>
          <label htmlFor="waitlist-email" className="label">
            Email address
          </label>
          <input
            id="waitlist-email"
            name="email"
            type="email"
            className="input"
            placeholder="amina@example.co.ke"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="waitlist-area" className="label">
          Neighborhood <span className="font-medium normal-case tracking-normal text-muted">(optional)</span>
        </label>
        <input
          id="waitlist-area"
          name="area"
          className="input"
          placeholder="Kilimani, Nairobi"
          autoComplete="address-level3"
          value={area}
          onChange={(event) => setArea(event.target.value)}
          maxLength={80}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-clay/25 bg-clay-soft px-4 py-3 text-[13px] font-semibold leading-snug text-clay"
        >
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-lg mt-6 w-full" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Saving your spot…
          </>
        ) : (
          <>
            Join the waitlist
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </>
        )}
      </button>
      <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
        No spam, no real messages. This MVP stores your name, email, role and area in its local SQLite database.
      </p>
    </form>
  );
}
