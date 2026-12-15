import { NextRequest, NextResponse } from "next/server";
import {
  getActiveUser,
  listSavedInstructors,
  removeSavedInstructor,
  saveInstructor,
} from "@/lib/db";

async function getLearner() {
  const user = await getActiveUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Sign in to save instructors." }, { status: 401 }) };
  }
  if (user.account_status === "suspended" || user.role !== "student") {
    return { user: null, response: NextResponse.json({ error: "An active learner account is required." }, { status: 403 }) };
  }
  return { user, response: null };
}

export async function GET() {
  const { user, response } = await getLearner();
  if (response || !user) return response;
  try {
    return NextResponse.json({ instructors: await listSavedInstructors(user.id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load saved instructors." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { user, response } = await getLearner();
  if (response || !user) return response;
  try {
    const body = await request.json();
    if (typeof body.instructorProfileId !== "string") {
      return NextResponse.json({ error: "Choose an instructor to save." }, { status: 400 });
    }
    await saveInstructor(user.id, body.instructorProfileId);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save this instructor." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { user, response } = await getLearner();
  if (response || !user) return response;
  try {
    const instructorProfileId = new URL(request.url).searchParams.get("instructorProfileId");
    if (!instructorProfileId) {
      return NextResponse.json({ error: "Choose an instructor to remove." }, { status: 400 });
    }
    await removeSavedInstructor(user.id, instructorProfileId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not remove this instructor." },
      { status: 400 }
    );
  }
}
