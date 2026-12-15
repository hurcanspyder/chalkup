import { NextRequest, NextResponse } from "next/server";
import {
  getActiveUser,
  isAdminUser,
  moderateInstructorVerification,
  moderateTutorReview,
  setAccountSuspension,
  setCategoryLeadPrice,
  setInstructorFeatured,
  updateLeadReportStatus,
} from "@/lib/db";

export async function POST(request: NextRequest) {
  const user = await getActiveUser();
  if (!user || !isAdminUser(user)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    switch (body.action) {
      case "review":
        if (typeof body.id !== "string" || !["approved", "rejected"].includes(body.decision)) break;
        await moderateTutorReview(body.id, body.decision);
        return NextResponse.json({ success: true });
      case "verification":
        if (typeof body.id !== "string" || !["verified", "rejected"].includes(body.decision)) break;
        await moderateInstructorVerification(body.id, body.decision);
        return NextResponse.json({ success: true });
      case "report":
        if (typeof body.id !== "string" || !["reviewed", "dismissed"].includes(body.decision)) break;
        await updateLeadReportStatus(user.id, body.id, body.decision);
        return NextResponse.json({ success: true });
      case "account":
        if (typeof body.userId !== "string" || typeof body.suspended !== "boolean") break;
        await setAccountSuspension(user.id, body.userId, body.suspended, String(body.reason ?? ""));
        return NextResponse.json({ success: true });
      case "featured":
        if (typeof body.instructorProfileId !== "string" || typeof body.featured !== "boolean") break;
        await setInstructorFeatured(user.id, body.instructorProfileId, body.featured);
        return NextResponse.json({ success: true });
      case "category-price":
        if (typeof body.categoryId !== "string") break;
        await setCategoryLeadPrice(user.id, body.categoryId, Number(body.unlockCost));
        return NextResponse.json({ success: true });
      default:
        return NextResponse.json({ error: "Choose a valid administrator action." }, { status: 400 });
    }
    return NextResponse.json({ error: "The administrator action is missing required values." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The administrator action failed." },
      { status: 400 }
    );
  }
}
