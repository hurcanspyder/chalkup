import { NextResponse } from "next/server";
import { closeLearnerRequirement, getActiveUser } from "@/lib/db";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage requirements." }, { status: 401 });
  if (user.account_status === "suspended") {
    return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
  }
  if (user.role !== "student") {
    return NextResponse.json({ error: "Only learner accounts can close requirements." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    await closeLearnerRequirement(user.id, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not close this requirement." },
      { status: 400 }
    );
  }
}
