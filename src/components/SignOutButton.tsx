"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/cn";

export function SignOutButton({
  variant = "sidebar",
  label = "Sign out",
}: {
  variant?: "sidebar" | "topbar";
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, return to the public landing page.
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  if (variant === "topbar") {
    return (
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={loading}
        aria-label="Sign out"
        title="Sign out"
        className="grid h-10 w-10 place-items-center rounded-full border border-sand bg-cream text-ink-2 transition hover:border-maroon/30 hover:text-maroon disabled:opacity-50"
      >
        {loading ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut aria-hidden="true" className="h-4 w-4" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={loading}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[11.5px] font-bold text-cream/55 transition hover:bg-white/[0.06] hover:text-cream disabled:opacity-50",
      )}
      title="Sign out of this demo session"
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}
