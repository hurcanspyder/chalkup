import { NextResponse } from "next/server";
import { getActiveUser, markNotificationRead } from "@/lib/db";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage notifications." }, { status: 401 });
  try {
    const { id } = await context.params;
    await markNotificationRead(user.id, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update notification." },
      { status: 400 }
    );
  }
}
