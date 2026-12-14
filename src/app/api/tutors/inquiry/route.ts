import { NextRequest, NextResponse } from "next/server";
import { createTutorInquiry } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tutorId = String(body.tutorId ?? "").trim();
    const studentName = String(body.studentName ?? "").trim();
    const studentEmail = String(body.studentEmail ?? "").trim();
    const studentPhone = String(body.studentPhone ?? "").trim();
    const preferredMode = String(body.preferredMode ?? "Online").trim();
    const message = String(body.message ?? "").trim();

    if (!tutorId || !studentName || !studentEmail || !studentPhone || !message) {
      return NextResponse.json(
        { error: "Please complete all fields to send your tutoring request." },
        { status: 400 }
      );
    }

    const inquiry = await createTutorInquiry({
      tutorId,
      studentName,
      studentEmail,
      studentPhone,
      preferredMode,
      message,
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send inquiry" },
      { status: 500 }
    );
  }
}
