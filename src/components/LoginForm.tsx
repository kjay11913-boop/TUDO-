"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Loader2,
  Lock,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";

type Step = "phone" | "code";

type ApiErrorShape = { error?: { code?: string; message?: string } };

export function LoginForm() {
  const router = useRouter();
  const otpRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("0712 345 678");
  const [maskedPhone, setMaskedPhone] = useState("+254 712 345 678");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (step === "code") {
      const id = window.setTimeout(() => otpRef.current?.focus(), 120);
      return () => window.clearTimeout(id);
    }
  }, [step]);

  async function requestCode(isResend = false) {
    setError(null);
    if (!isResend) setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; phone?: string; demoCode?: string; expiresInSeconds?: number; error?: { message?: string } }
        | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error?.message ?? "We couldn't send a code just now. Please try again.");
      }
      setMaskedPhone(data.phone ?? phone);
      setDemoCode(data.demoCode ?? null);
      setCode("");
      setStep("code");
      setInfo(
        isResend
          ? `A fresh code is ready for ${data.phone ?? phone}. The previous code no longer works.`
          : null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(override?: string) {
    const candidate = (override ?? code).replace(/\D/g, "");
    setError(null);
    setInfo(null);
    if (candidate.length !== 6) {
      setError("Enter the 6-digit code to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: candidate }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; redirect?: string; error?: ApiErrorShape["error"] }
        | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error?.message ?? "That code didn't work. Please try again.");
      }
      router.replace(data.redirect ?? "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone.trim()) {
      setError("Enter your phone number first.");
      return;
    }
    void requestCode(false);
  }

  function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyCode();
  }

  function changeNumber() {
    setStep("phone");
    setCode("");
    setError(null);
    setInfo(null);
    setDemoCode(null);
  }

  return (
    <div className="card overflow-hidden p-0">
      {/* Step indicator */}
      <div className="flex items-center gap-2 border-b border-sand/80 bg-cream/70 px-6 py-4 sm:px-8">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold",
              step === "code" ? "bg-sage text-white" : "bg-maroon text-cream",
            )}
          >
            {step === "code" ? <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} /> : "1"}
          </span>
          <span className={cn("text-[12px] font-bold", step === "phone" ? "text-ink" : "text-muted")}>
            Phone number
          </span>
        </div>
        <span className="mx-1 h-px flex-1 bg-sand" />
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold transition",
              step === "code" ? "bg-maroon text-cream" : "bg-sand-2 text-muted",
            )}
          >
            2
          </span>
          <span className={cn("text-[12px] font-bold", step === "code" ? "text-ink" : "text-muted")}>
            Verify code
          </span>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {step === "phone" ? (
          <div>
            <p className="eyebrow text-maroon">Welcome back</p>
            <h1 className="display mt-2 text-[2.15rem] leading-[1.05] text-ink sm:text-[2.4rem]">
              Habari! Karibu Tudo.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Enter the demo household&apos;s phone number and we&apos;ll generate a 6-digit code.
              No SMS is sent — this is a mocked OTP flow.
            </p>

            <form onSubmit={handlePhoneSubmit} className="mt-6" noValidate>
              <label htmlFor="login-phone" className="label">
                Phone number
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
                  <Phone aria-hidden="true" className="h-4 w-4" />
                </span>
                <input
                  id="login-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="input pl-11 tabular"
                  placeholder="0712 345 678"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby="login-phone-hint"
                  required
                />
              </div>
              <p id="login-phone-hint" className="mt-2 text-[11.5px] font-semibold leading-relaxed text-muted">
                Demo household: <span className="tabular font-extrabold text-ink-2">0712 345 678</span>{" "}
                (Amina Wanjiku, Kilimani). Other numbers will not have an account.
              </p>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl border border-clay/25 bg-clay-soft px-4 py-3 text-[13px] font-semibold leading-snug text-clay"
                >
                  {error}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-lg mt-5 w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Generating a code…
                  </>
                ) : (
                  <>
                    Send my code
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-sand bg-cream/60 p-4 text-[12px] leading-relaxed text-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
              <span>
                <strong className="font-bold text-ink-2">No passwords, no real SMS.</strong> Codes live in
                server memory for 5 minutes and lock after 5 wrong attempts. Sessions use a signed, HttpOnly
                cookie.
              </span>
            </div>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={changeNumber}
              className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-bold text-muted transition hover:text-maroon"
              disabled={loading}
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              Use a different number
            </button>

            <p className="eyebrow text-maroon">One more step</p>
            <h1 className="display mt-2 text-[2.15rem] leading-[1.05] text-ink sm:text-[2.4rem]">
              Enter your 6-digit code.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              We generated a code for{" "}
              <strong className="tabular font-extrabold text-ink-2">{maskedPhone}</strong>. It expires in 5
              minutes.
            </p>

            {demoCode && (
              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-gold/30 bg-gold-soft/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold-deep">
                      Demo mode
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink-2">
                      Your code is{" "}
                      <span className="tabular text-[15px] font-extrabold tracking-[0.16em] text-maroon">
                        {demoCode}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-dark btn-sm shrink-0"
                  onClick={() => void verifyCode(demoCode)}
                  disabled={loading}
                >
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  Use demo code
                </button>
              </div>
            )}

            <form onSubmit={handleCodeSubmit} className="mt-5" noValidate>
              <label htmlFor="login-code" className="label">
                Verification code
              </label>
              <input
                ref={otpRef}
                id="login-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="input tabular h-16 pl-[0.42em] text-center text-[26px] font-extrabold tracking-[0.42em]"
                placeholder="••••••"
                maxLength={6}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby="login-code-hint"
                required
              />
              <p id="login-code-hint" className="mt-2 text-[11.5px] font-semibold text-muted">
                Type the 6 digits, or use the demo button above to sign in instantly.
              </p>

              {info && (
                <p
                  role="status"
                  className="mt-4 flex items-start gap-2 rounded-2xl border border-sage/20 bg-sage-soft px-4 py-3 text-[13px] font-semibold leading-snug text-sage-deep"
                >
                  <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  {info}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl border border-clay/25 bg-clay-soft px-4 py-3 text-[13px] font-semibold leading-snug text-clay"
                >
                  {error}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-lg mt-5 w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Checking your code…
                  </>
                ) : (
                  <>
                    Verify &amp; open Tudo
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void requestCode(true)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-maroon transition hover:underline disabled:opacity-50"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Resend code
              </button>
              <span className="text-[11.5px] font-semibold text-muted">Mocked delivery · no SMS</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
