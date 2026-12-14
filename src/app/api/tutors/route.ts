import { NextRequest, NextResponse } from "next/server";
import {
  getActiveUser,
  listTutors,
  saveTutorAvatarFile,
  upsertTutorProfile,
} from "@/lib/db";
import type { TeachingMode } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tutors = await listTutors({
      subject: searchParams.get("subject") ?? undefined,
      mode: searchParams.get("mode") ?? undefined,
      city: searchParams.get("city") ?? undefined,
      query: searchParams.get("q") ?? undefined,
      maxFee: searchParams.get("maxFee") ? Number(searchParams.get("maxFee")) : undefined,
    });
    return NextResponse.json({ tutors });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load tutors" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "tutor") {
      return NextResponse.json(
        { error: "Only tutor accounts can create or edit tutor profiles." },
        { status: 403 }
      );
    }

    const contentType = req.headers.get("content-type") ?? "";
    let fullName = "";
    let headline = "";
    let bio = "";
    let education = "";
    let subjects: string[] = [];
    let hourlyFee = 0;
    let teachingMode: TeachingMode = "Both";
    let city = "";
    let availability = "";
    let yearsExperience = 1;
    let languages: string[] = ["English"];
    let avatarUrl: string | null | undefined = undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      fullName = String(formData.get("fullName") ?? "");
      headline = String(formData.get("headline") ?? "");
      bio = String(formData.get("bio") ?? "");
      education = String(formData.get("education") ?? "");
      subjects = String(formData.get("subjects") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      hourlyFee = Number(formData.get("hourlyFee") ?? 0);
      teachingMode = String(formData.get("teachingMode") ?? "Both") as TeachingMode;
      city = String(formData.get("city") ?? "");
      availability = String(formData.get("availability") ?? "");
      yearsExperience = Number(formData.get("yearsExperience") ?? 1);
      languages = String(formData.get("languages") ?? "English")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const avatarFile = formData.get("avatar");
      if (avatarFile instanceof File && avatarFile.size > 0) {
        avatarUrl = await saveTutorAvatarFile(user.id, avatarFile);
      }
    } else {
      const body = await req.json();
      fullName = String(body.fullName ?? "");
      headline = String(body.headline ?? "");
      bio = String(body.bio ?? "");
      education = String(body.education ?? "");
      subjects = Array.isArray(body.subjects)
        ? body.subjects
        : String(body.subjects ?? "")
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean);
      hourlyFee = Number(body.hourlyFee ?? 0);
      teachingMode = String(body.teachingMode ?? "Both") as TeachingMode;
      city = String(body.city ?? "");
      availability = String(body.availability ?? "");
      yearsExperience = Number(body.yearsExperience ?? 1);
      languages = Array.isArray(body.languages)
        ? body.languages
        : String(body.languages ?? "English")
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean);
      avatarUrl = body.avatarUrl;
    }

    if (!fullName.trim() || !headline.trim() || !bio.trim() || !education.trim() || subjects.length === 0) {
      return NextResponse.json(
        { error: "Please fill in your name, headline, bio, education, and at least one subject." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(hourlyFee) || hourlyFee <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid hourly fee in INR." },
        { status: 400 }
      );
    }

    const saved = await upsertTutorProfile(user.id, {
      fullName,
      headline,
      bio,
      education,
      subjects,
      hourlyFee,
      teachingMode,
      city: city || "Online",
      availability: availability || "Flexible evenings & weekends",
      yearsExperience: Math.max(0, yearsExperience),
      languages: languages.length > 0 ? languages : ["English"],
      avatarUrl,
    });

    return NextResponse.json({ tutor: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save tutor profile" },
      { status: 500 }
    );
  }
}
