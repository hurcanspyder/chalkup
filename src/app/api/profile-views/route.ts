import { NextRequest, NextResponse } from "next/server";
import { getActiveUser, recordInstructorProfileView } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body.instructorProfileId !== "string") {
      return NextResponse.json({ error: "A valid instructor profile is required." }, { status: 400 });
    }
    const user = await getActiveUser();
    await recordInstructorProfileView(body.instructorProfileId, user?.id ?? null);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not record profile view." },
      { status: 400 }
    );
  }
}
