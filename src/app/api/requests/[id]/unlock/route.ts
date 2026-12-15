import { NextRequest, NextResponse } from "next/server";
import { getActiveUser, unlockStudentContact } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getActiveUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in as a tutor to unlock student contacts." },
        { status: 401 }
      );
    }
    if (user.account_status === "suspended") {
      return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
    }
    if (user.role !== "tutor") {
      return NextResponse.json(
        { error: "Only tutor accounts can unlock student contacts." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const result = await unlockStudentContact(user.id, id);

    if (result.status === "insufficient_credits") {
      return NextResponse.json(result, { status: 402 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unlock failed" },
      { status: 500 }
    );
  }
}
