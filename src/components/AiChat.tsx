"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Field } from "@/components/ui";
import type { AiPageData, ChatMessage } from "@/lib/dto";

type AiChatProps = {
  data: AiPageData;
};

export function AiChat({ data }: AiChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "greeting",
      role: "assistant",
      text: data.greeting.reply,
      suggestions: data.greeting.suggestions,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  function addMessage(role: "user" | "assistant", text: string, suggestions?: string[]) {
    setMessages((current) => [
      ...current,
      { id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, role, text, suggestions },
    ]);
  }

  async function sendMessage(message: string) {
    const trimmed = message.trim();
    if (!trimmed || busy) return;
    addMessage("user", trimmed);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; reply?: string; suggestions?: string[]; error?: { message?: string } }
        | null;
      if (!res.ok || !body?.ok || typeof body.reply !== "string") {
        addMessage(
          "assistant",
          (body as { error?: { message?: string } } | null)?.error?.message ?? "The helper could not answer that yet.",
        );
        return;
      }
      addMessage("assistant", body.reply, body.suggestions);
    } catch {
      addMessage("assistant", "The helper could not answer that yet. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Insights */}
      <div className="grid gap-4 md:grid-cols-2">
        {data.insights.map((insight) => (
          <div key={insight.id} className="rounded-[24px] border border-sand/80 bg-cream p-5 shadow-soft">
            <p className="eyebrow text-muted">{insight.eyebrow}</p>
            <h3 className="display mt-1.5 text-xl text-ink">{insight.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{insight.body}</p>
            <a href={insight.actionHref} className="btn btn-soft btn-sm mt-4 inline-block">
              {insight.actionLabel}
            </a>
          </div>
        ))}
      </div>

      {/* Chat card */}
      <section className="card p-6 sm:p-7">
        <h2 className="display text-2xl text-ink">Household helper</h2>
        <p className="mt-1 text-[13px] text-muted">
          Local, rule-based answers using your real household data. Try a suggestion or ask freely.
        </p>

        <div className="mt-6 flex max-h-[420px] flex-col gap-4 overflow-y-auto rounded-[24px] border border-sand/80 bg-cream p-5">
          {messages.map((message) => (
            <div key={message.id} className={`flex flex-col ${message.role === "user" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                  message.role === "user"
                    ? "bg-maroon text-cream"
                    : "bg-sand-2 text-ink"
                }`}
              >
                {message.text}
              </div>
              {message.suggestions && message.suggestions.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {message.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="chip chip-neutral"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {busy ? <p className="text-[12.5px] text-muted">Thinking…</p> : null}
        </div>

        <div className="mt-5">
          <Field label="Ask about rent, utilities, points, fees, or nearby merchants">
            <div className="flex gap-2">
              <input
                className="input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder="e.g. Where should I buy coffee nearby?"
              />
              <button
                type="button"
                onClick={() => void sendMessage(input)}
                disabled={busy || input.trim().length === 0}
                className="btn btn-primary"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </Field>
        </div>
      </section>
    </div>
  );
}
