import { NextResponse } from "next/server";
import { analyzeWithGemini, answerWithGemini } from "../../../../lib/ai";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (typeof payload?.request === "string" && payload.request.trim()) {
      const answer = await answerWithGemini(payload, payload.request.trim());
      return NextResponse.json({ ok: true, answer });
    }
    const ai = await analyzeWithGemini(payload);
    return NextResponse.json({ ok: true, ai });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI analysis failed.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  }
}
