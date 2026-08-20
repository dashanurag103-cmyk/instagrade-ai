import { NextResponse } from "next/server";
import { getRunStatus, getProfileResult } from "../../../../lib/apify";
import { scoreProfile } from "../../../../lib/scoring";
import type { AccountTypeId, GoalId } from "../../../../lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const runId = url.searchParams.get("runId");
    const accountType = (url.searchParams.get("accountType") || "creator") as AccountTypeId;
    const goal = (url.searchParams.get("goal") || "branding") as GoalId;
    const customGoal = url.searchParams.get("customGoal") || "";
    if (!runId) return NextResponse.json({ ok: false, message: "Missing runId." }, { status: 400 });

    const status = await getRunStatus(runId);
    if (status.status === "SUCCEEDED") {
      if (!status.datasetId) return NextResponse.json({ ok: false, message: "The run succeeded but no dataset was returned." }, { status: 502 });
      const profile = await getProfileResult(status.datasetId, "unknown");
      if (profile.isPrivate) {
        return NextResponse.json({ ok: false, status: "PRIVATE", message: "This Instagram account is private. Please provide a public Instagram account." }, { status: 403 });
      }
      const { score, signals } = scoreProfile(profile, accountType, goal);
      return NextResponse.json({ ok: true, status: "SUCCEEDED", profile, score, signals, accountType, goal, customGoal });
    }
    if (["FAILED", "ABORTED", "TIMED-OUT"].includes(status.status)) {
      return NextResponse.json({ ok: false, status: status.status, message: "The public profile provider could not complete the lookup. Please try again." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, status: status.status, message: status.status === "RUNNING" ? "Finding the profile…" : "Preparing the profile audit…" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not check the profile lookup.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  }
}
