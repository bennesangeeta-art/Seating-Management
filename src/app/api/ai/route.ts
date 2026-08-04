import { NextResponse } from "next/server";
import type { AiAction, AiResponse, SeatingState } from "@/lib/types";
import { buildAiContext, getSeatByLabel, findEmployee } from "@/lib/seating";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are an office seating allocation assistant for Harbor Co.
You receive the current seating roster and an admin's natural-language request.
Respond with ONLY valid JSON (no markdown) matching this schema:
{
  "message": "short human-readable confirmation or clarification",
  "actions": [
    { "type": "assign", "employeeId": "e1", "seatId": "s-0-0", "reason": "..." },
    { "type": "unassign", "employeeId": "e1", "reason": "..." },
    { "type": "swap", "employeeIdA": "e1", "employeeIdB": "e2", "reason": "..." }
  ]
}

Rules:
- Use employee ids and seat ids from the provided context exactly.
- Prefer seat labels in the user prompt (e.g. A1, B5) — map them to seat ids from context.
- If a target seat is occupied, still assign (the system will displace the previous occupant).
- If the request is unclear or impossible, return actions: [] and explain in message.
- Only include actions that fulfill the request. Do not invent employees or seats.
- Keep message concise (1–2 sentences).`;

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Model did not return JSON");
  }
}

function normalizeActions(
  raw: unknown,
  state: SeatingState
): AiAction[] {
  if (!Array.isArray(raw)) return [];
  const actions: AiAction[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const type = obj.type;

    if (type === "assign") {
      let employeeId = String(obj.employeeId ?? "");
      let seatId = String(obj.seatId ?? "");

      // Resolve by name/label if model sent those instead
      if (!state.employees.some((e) => e.id === employeeId)) {
        const emp = findEmployee(state, employeeId || String(obj.employee ?? ""));
        if (emp) employeeId = emp.id;
      }
      if (!state.seats.some((s) => s.id === seatId)) {
        const seat =
          getSeatByLabel(state, seatId) ||
          getSeatByLabel(state, String(obj.seatLabel ?? obj.seat ?? ""));
        if (seat) seatId = seat.id;
      }

      if (
        state.employees.some((e) => e.id === employeeId) &&
        state.seats.some((s) => s.id === seatId && !s.isWalkway)
      ) {
        actions.push({
          type: "assign",
          employeeId,
          seatId,
          reason: String(obj.reason ?? ""),
        });
      }
    } else if (type === "unassign") {
      let employeeId = String(obj.employeeId ?? "");
      if (!state.employees.some((e) => e.id === employeeId)) {
        const emp = findEmployee(state, employeeId);
        if (emp) employeeId = emp.id;
      }
      if (state.employees.some((e) => e.id === employeeId)) {
        actions.push({
          type: "unassign",
          employeeId,
          reason: String(obj.reason ?? ""),
        });
      }
    } else if (type === "swap") {
      let employeeIdA = String(obj.employeeIdA ?? "");
      let employeeIdB = String(obj.employeeIdB ?? "");
      if (!state.employees.some((e) => e.id === employeeIdA)) {
        const emp = findEmployee(state, employeeIdA);
        if (emp) employeeIdA = emp.id;
      }
      if (!state.employees.some((e) => e.id === employeeIdB)) {
        const emp = findEmployee(state, employeeIdB);
        if (emp) employeeIdB = emp.id;
      }
      if (
        state.employees.some((e) => e.id === employeeIdA) &&
        state.employees.some((e) => e.id === employeeIdB)
      ) {
        actions.push({
          type: "swap",
          employeeIdA,
          employeeIdB,
          reason: String(obj.reason ?? ""),
        });
      }
    }
  }

  return actions;
}

async function callGroq(prompt: string, context: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Current seating:\n${context}\n\nAdmin request: ${prompt}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq API error: ${res.status} ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? "";
}

async function callGemini(prompt: string, context: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${SYSTEM_PROMPT}\n\nCurrent seating:\n${context}\n\nAdmin request: ${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error: ${res.status} ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

/** Lightweight offline fallback for demos without an API key */
function localFallback(prompt: string, state: SeatingState): AiResponse {
  const text = prompt.toLowerCase();

  const swapMatch = text.match(/swap\s+(.+?)\s+(?:and|with)\s+(.+)/i);
  if (swapMatch) {
    const a = findEmployee(state, swapMatch[1].replace(/['"]/g, "").trim());
    const b = findEmployee(state, swapMatch[2].replace(/['".!?]/g, "").trim());
    if (a && b) {
      return {
        message: `Swapped ${a.name} and ${b.name}.`,
        actions: [
          {
            type: "swap",
            employeeIdA: a.id,
            employeeIdB: b.id,
            reason: "Local parser swap",
          },
        ],
      };
    }
  }

  const moveMatch = text.match(
    /(?:move|assign|seat|put)\s+(.+?)\s+(?:to|at|in)\s+(?:seat\s+)?([a-f][1-8])/i
  );
  if (moveMatch) {
    const emp = findEmployee(state, moveMatch[1].replace(/['"]/g, "").trim());
    const seat = getSeatByLabel(state, moveMatch[2]);
    if (emp && seat) {
      return {
        message: `Assigned ${emp.name} to seat ${seat.label}.`,
        actions: [
          {
            type: "assign",
            employeeId: emp.id,
            seatId: seat.id,
            reason: "Local parser assign",
          },
        ],
      };
    }
  }

  const unassignMatch = text.match(
    /(?:unassign|clear|remove)\s+(.+?)(?:\s+from|\s*$)/i
  );
  if (unassignMatch) {
    const emp = findEmployee(
      state,
      unassignMatch[1].replace(/['".!?]/g, "").trim()
    );
    if (emp) {
      return {
        message: `Unassigned ${emp.name}.`,
        actions: [
          {
            type: "unassign",
            employeeId: emp.id,
            reason: "Local parser unassign",
          },
        ],
      };
    }
  }

  return {
    message:
      'No AI API key configured. Try: "Move Ava Chen to seat C2", "Swap Marcus Webb and Priya Nair", or "Unassign Noah Kim". Add GROQ_API_KEY or GEMINI_API_KEY for full natural language.',
    actions: [],
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      prompt?: string;
      state?: SeatingState;
    };

    const prompt = body.prompt?.trim();
    const state = body.state;

    if (!prompt || !state) {
      return NextResponse.json(
        { error: "prompt and state are required" },
        { status: 400 }
      );
    }

    const context = buildAiContext(state);
    const hasGroq = Boolean(process.env.GROQ_API_KEY);
    const hasGemini = Boolean(
      process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
    );

    let content: string | null = null;
    let provider = "local";

    try {
      if (hasGroq) {
        content = await callGroq(prompt, context);
        provider = "groq";
      } else if (hasGemini) {
        content = await callGemini(prompt, context);
        provider = "gemini";
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI provider failed";
      return NextResponse.json({ error: message }, { status: 502 });
    }

    if (!content) {
      const fallback = localFallback(prompt, state);
      return NextResponse.json({ ...fallback, provider });
    }

    const parsed = extractJson(content) as {
      message?: string;
      actions?: unknown;
    };

    const response: AiResponse & { provider: string } = {
      message: parsed.message || "Done.",
      actions: normalizeActions(parsed.actions, state),
      provider,
    };

    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
