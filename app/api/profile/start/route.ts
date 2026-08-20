import { NextResponse } from "next/server";
import { startProfileRun } from "../../../../lib/apify";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const profile = typeof body?.profile === "string" ? body.profile : "";
    const accountType = typeof body?.accountType === "string" ? body.accountType : "creator";
    const goal = typeof body?.goal === "string" ? body.goal : "branding";
    const customGoal = typeof body?.customGoal === "string" ? body.customGoal.trim() : "";
    const run = await startProfileRun(profile);
    return NextResponse.json({ ok: true, ...run, accountType, goal, customGoal });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start the profile lookup.";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
