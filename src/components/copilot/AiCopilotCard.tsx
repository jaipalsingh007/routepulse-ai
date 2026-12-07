"use client";

import React, { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";

const QUICK_PROMPTS = [
  "Summarize current SLA risks & reroutes",
  "How can we lower fuel cost & CO2 today?",
  "Impact of Silk Board disruption on ETAs",
];

export function AiCopilotCard() {
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState<string>(
    "Ask me about active SLA risks, EV vs. diesel fuel arbitrage, or live Silk Board / ORR detours."
  );
  const [provider, setProvider] = useState<string>("routepulse-engine");
  const [loading, setLoading] = useState(false);

  async function askCopilot(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = (await res.json()) as { reply?: string; provider?: string; error?: string };
      if (data.reply) {
        setReply(data.reply);
        setProvider(data.provider ?? "routepulse-engine");
      } else {
        setReply(data.error ?? "Unable to compute recommendation right now.");
      }
    } catch {
      setReply("Network error while reaching AI Dispatch Co-Pilot.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              AI Dispatch Co-Pilot
            </h3>
            <p className="text-xs text-slate-400">
              Real-time route &amp; fuel intelligence ({provider})
            </p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 text-emerald-400" />
      </div>

      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 text-xs leading-relaxed text-slate-200 whitespace-pre-line min-h-[92px]">
        {loading ? "Analyzing fleet telemetry & traffic graph..." : reply}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setPrompt(q);
              void askCopilot(q);
            }}
            className="text-xs px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/70 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askCopilot(prompt);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about fuel savings, delays, or vehicle swaps..."
          className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          Ask
        </button>
      </form>
    </div>
  );
}
