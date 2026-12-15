import { NextRequest, NextResponse } from "next/server";
import { getActiveUser, updateLearnerResponse } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ responseId: string }> }
) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage responses." }, { status: 401 });
  if (user.account_status === "suspended") {
    return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
  }
  if (user.role !== "student") {
    return NextResponse.json({ error: "Only learner accounts can manage responses." }, { status: 403 });
  }

  try {
    const body = await request.json();
    if (body.decision !== "accepted" && body.decision !== "declined") {
      return NextResponse.json({ error: "Choose accept or decline." }, { status: 400 });
    }
    const { responseId } = await context.params;
    await updateLearnerResponse(user.id, responseId, body.decision);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update this response." },
      { status: 400 }
    );
  }
}
