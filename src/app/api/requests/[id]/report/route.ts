import { NextRequest, NextResponse } from "next/server";
import { getActiveUser, reportLead } from "@/lib/db";

const REASONS = ["closed", "inaccurate", "duplicate", "spam", "other"] as const;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to report a requirement." }, { status: 401 });
  if (user.account_status === "suspended" || user.role !== "tutor") {
    return NextResponse.json({ error: "An active instructor account is required." }, { status: 403 });
  }
  try {
    const body = await request.json();
    if (!REASONS.includes(body.reason)) {
      return NextResponse.json({ error: "Choose a valid report reason." }, { status: 400 });
    }
    const details = typeof body.details === "string" ? body.details.trim() : "";
    if (details.length > 1000) {
      return NextResponse.json({ error: "Report details must be under 1,000 characters." }, { status: 400 });
    }
    const { id } = await context.params;
    await reportLead({
      reporterUserId: user.id,
      requirementId: id,
      reason: body.reason,
      details,
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not report this requirement." },
      { status: 400 }
    );
  }
}
