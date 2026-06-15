import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const SYSTEM_PROMPT = `You are an expert at writing conventional commit messages.
Given a git diff, produce exactly ONE commit message in this format:

<type>(<optional scope>): <short imperative subject, max 72 chars>

<body: 1-3 sentences explaining WHAT changed and WHY. Be concise.>

Rules:
- type must be one of: feat, fix, refactor, docs, style, test, chore, perf, ci, build
- subject is lowercase, no trailing period
- body is separated from subject by a blank line
- output ONLY the commit message — no markdown fences, no explanation, no extra text`;

export async function POST(req: NextRequest) {
  const { diff } = await req.json();

  if (!diff || typeof diff !== "string" || diff.trim().length === 0) {
    return NextResponse.json({ error: "No diff provided." }, { status: 400 });
  }

  if (diff.length > 30000) {
    return NextResponse.json({ error: "Diff too large (max 30 000 chars)." }, { status: 413 });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      temperature: 0.3,
      max_tokens: 300,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Here is the git diff:\n\n${diff}` },
      ],
    });

    const message = completion.choices[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ message });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OpenAI request failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
