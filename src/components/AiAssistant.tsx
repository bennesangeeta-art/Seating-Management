"use client";

import { useSeating } from "@/lib/store";
import type { AiAction } from "@/lib/types";
import { useState } from "react";

interface ChatMessage {
  id: string;
  role: "admin" | "assistant";
  text: string;
  actions?: AiAction[];
  provider?: string;
}

const SUGGESTIONS = [
  "Move Ava Chen to seat C2",
  "Swap Marcus Webb and Priya Nair",
  "Unassign Noah Kim",
  "Seat Hannah Park at D5",
];

export function AiAssistant() {
  const { state, applyActions } = useSeating();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Admin AI ready. Ask me to assign, move, unassign, or swap employees by name and seat label (e.g. A1, B5).",
    },
  ]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setPrompt("");
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "admin", text: trimmed },
    ]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, state }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: data.error || "Something went wrong talking to the AI.",
          },
        ]);
        return;
      }

      const actions = (data.actions ?? []) as AiAction[];
      if (actions.length) applyActions(actions);

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.message || "Updated seating.",
          actions,
          provider: data.provider,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: "Network error — could not reach the AI endpoint.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-panel" aria-label="AI seating assistant">
      <div className="panel-heading">
        <div>
          <h2>Admin AI</h2>
          <p>Natural-language seat changes</p>
        </div>
        <span className="ai-badge">Assistant</span>
      </div>

      <div className="suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="suggestion"
            onClick={() => send(s)}
            disabled={loading}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="chat-log" role="log" aria-live="polite">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`chat-bubble chat-${m.role}`}
          >
            <p>{m.text}</p>
            {m.actions && m.actions.length > 0 && (
              <ul className="action-list">
                {m.actions.map((a, i) => (
                  <li key={i}>
                    {a.type === "assign" &&
                      `assign ${a.employeeId} → ${a.seatId}`}
                    {a.type === "unassign" && `unassign ${a.employeeId}`}
                    {a.type === "swap" &&
                      `swap ${a.employeeIdA} ↔ ${a.employeeIdB}`}
                  </li>
                ))}
              </ul>
            )}
            {m.provider && (
              <span className="provider-tag">via {m.provider}</span>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble chat-assistant chat-loading">
            Thinking…
          </div>
        )}
      </div>

      <form
        className="ai-form"
        onSubmit={(e) => {
          e.preventDefault();
          void send(prompt);
        }}
      >
        <textarea
          className="field ai-input"
          rows={2}
          placeholder="e.g. Move Jordan Lee next to the design team at B5"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="primary-btn" disabled={loading || !prompt.trim()}>
          {loading ? "Working…" : "Apply"}
        </button>
      </form>
    </section>
  );
}
