import { NextRequest, NextResponse } from "next/server";
import { createTutorReview, getActiveUser } from "@/lib/db";

export async function POST(request: NextRequest) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Sign in to submit a review." }, { status: 401 });
  if (user.account_status === "suspended" || user.role !== "student") {
    return NextResponse.json({ error: "An active learner account is required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const rating = Number(body.rating);
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (
      typeof body.requirementId !== "string" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      !comment ||
      comment.length > 2000
    ) {
      return NextResponse.json({ error: "Provide a requirement, 1–5 star rating, and review up to 2,000 characters." }, { status: 400 });
    }
    await createTutorReview({
      learnerUserId: user.id,
      learnerName: user.full_name,
      requirementId: body.requirementId,
      rating,
      comment,
    });
    return NextResponse.json({ success: true, moderationStatus: "pending" }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not submit your review." },
      { status: 400 }
    );
  }
}
