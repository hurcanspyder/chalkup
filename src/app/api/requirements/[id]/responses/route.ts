import { NextRequest, NextResponse } from "next/server";
import { createRequirementResponse, getActiveUser } from "@/lib/db";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to respond to requirements." }, { status: 401 });
  if (user.account_status === "suspended") {
    return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
  }
  if (user.role !== "tutor") {
    return NextResponse.json({ error: "Only instructor accounts can respond." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 2000) {
      return NextResponse.json({ error: "Write a response of up to 2,000 characters." }, { status: 400 });
    }
    const { id } = await context.params;
    const responseId = await createRequirementResponse(user.id, id, message);
    return NextResponse.json({ responseId }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send your response." },
      { status: 400 }
    );
  }
}
