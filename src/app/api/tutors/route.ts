import { NextRequest, NextResponse } from "next/server";
import {
  getActiveUser,
  listTutorPage,
  saveTutorAvatarFile,
  upsertTutorProfile,
} from "@/lib/db";
import { isValidInstructorLocation } from "@/lib/india-locations";
import { parseSkillIds } from "@/lib/skill-input";
import type {
  InstructorPortfolioItem,
  InstructorPricingUnit,
  TeachingMode,
} from "@/lib/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parsePortfolioItems(value: unknown): InstructorPortfolioItem[] | null | undefined {
  if (value === undefined || value === null || value === "") return undefined;

  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length > 10) return null;

  const items: InstructorPortfolioItem[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) return null;
    const mediaType = entry.media_type;
    const externalUrl = entry.external_url;
    const caption = entry.caption;
    if (
      (mediaType !== "image" && mediaType !== "video") ||
      typeof externalUrl !== "string" ||
      externalUrl.length > 2048 ||
      (caption !== undefined && caption !== null && typeof caption !== "string") ||
      (typeof caption === "string" && caption.length > 200)
    ) {
      return null;
    }

    try {
      const url = new URL(externalUrl);
      if (url.protocol !== "https:" || url.username || url.password) return null;
    } catch {
      return null;
    }

    items.push({
      media_type: mediaType,
      external_url: externalUrl,
      caption: typeof caption === "string" ? caption.trim() : "",
    });
  }

  return items;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tutors = await listTutorPage({
      subject: searchParams.get("subject") ?? undefined,
      mode: searchParams.get("mode") ?? undefined,
      city: searchParams.get("city") ?? undefined,
      query: searchParams.get("q") ?? undefined,
      minFee: searchParams.get("minFee") ? Number(searchParams.get("minFee")) : undefined,
      maxFee: searchParams.get("maxFee") ? Number(searchParams.get("maxFee")) : undefined,
    }, Number(searchParams.get("page") ?? 1), Number(searchParams.get("pageSize") ?? 12));
    return NextResponse.json(tutors);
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
    let pricingUnit: InstructorPricingUnit = "hour";
    let sessionDurationMinutes: number | null = null;
    let teachingMode: TeachingMode = "Both";
    let city = "";
    let state = "";
    let pincode = "";
    let serviceAreas: string[] = [];
    let specialistDetails = "";
    let availability = "";
    let yearsExperience = 1;
    let languages: string[] = ["English"];
    let skillIds: string[] | undefined;
    let portfolioItems: InstructorPortfolioItem[] | undefined;
    let avatarUrl: string | null | undefined = undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const parsedSkillIds = parseSkillIds(formData.get("skillIds"));
      if (parsedSkillIds === null) {
        return NextResponse.json({ error: "Invalid skill selections." }, { status: 400 });
      }
      skillIds = parsedSkillIds;
      const parsedPortfolioItems = parsePortfolioItems(formData.get("portfolioItems"));
      if (parsedPortfolioItems === null) {
        return NextResponse.json({ error: "Invalid portfolio links." }, { status: 400 });
      }
      portfolioItems = parsedPortfolioItems;
      fullName = String(formData.get("fullName") ?? "");
      headline = String(formData.get("headline") ?? "");
      bio = String(formData.get("bio") ?? "");
      education = String(formData.get("education") ?? "");
      subjects = String(formData.get("subjects") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      hourlyFee = Number(formData.get("hourlyFee") ?? 0);
      pricingUnit = String(formData.get("pricingUnit") ?? "hour") as InstructorPricingUnit;
      sessionDurationMinutes = Number(formData.get("sessionDurationMinutes") ?? 0) || null;
      teachingMode = String(formData.get("teachingMode") ?? "Both") as TeachingMode;
      city = String(formData.get("city") ?? "");
      state = String(formData.get("state") ?? "").trim();
      pincode = String(formData.get("pincode") ?? "").trim();
      serviceAreas = String(formData.get("serviceAreas") ?? "")
        .split(",")
        .map((area) => area.trim())
        .filter(Boolean);
      specialistDetails = String(formData.get("specialistDetails") ?? "").trim();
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
      const parsedSkillIds = parseSkillIds(body.skillIds);
      if (parsedSkillIds === null) {
        return NextResponse.json({ error: "Invalid skill selections." }, { status: 400 });
      }
      skillIds = parsedSkillIds;
      const parsedPortfolioItems = parsePortfolioItems(body.portfolioItems);
      if (parsedPortfolioItems === null) {
        return NextResponse.json({ error: "Invalid portfolio links." }, { status: 400 });
      }
      portfolioItems = parsedPortfolioItems;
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
      pricingUnit = String(body.pricingUnit ?? "hour") as InstructorPricingUnit;
      sessionDurationMinutes = Number(body.sessionDurationMinutes ?? 0) || null;
      teachingMode = String(body.teachingMode ?? "Both") as TeachingMode;
      city = String(body.city ?? "");
      state = String(body.state ?? "").trim();
      pincode = String(body.pincode ?? "").trim();
      serviceAreas = Array.isArray(body.serviceAreas)
        ? body.serviceAreas.map((area: unknown) => String(area).trim()).filter(Boolean)
        : String(body.serviceAreas ?? "")
            .split(",")
            .map((area: string) => area.trim())
            .filter(Boolean);
      specialistDetails = String(body.specialistDetails ?? "").trim();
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

    if (!fullName.trim() || !headline.trim() || !bio.trim() || subjects.length === 0) {
      return NextResponse.json(
        { error: "Please fill in your name, introduction, biography, and at least one skill." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(hourlyFee) || hourlyFee <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid hourly fee in INR." },
        { status: 400 }
      );
    }
    if (pricingUnit !== "hour" && pricingUnit !== "session") {
      return NextResponse.json({ error: "Choose a valid rate unit." }, { status: 400 });
    }
    if (
      pricingUnit === "session" &&
      (!Number.isInteger(sessionDurationMinutes) ||
        sessionDurationMinutes === null ||
        sessionDurationMinutes < 15 ||
        sessionDurationMinutes > 480)
    ) {
      return NextResponse.json(
        { error: "Session duration must be between 15 and 480 minutes." },
        { status: 400 }
      );
    }
    if (pincode && !/^\d{6}$/.test(pincode)) {
      return NextResponse.json({ error: "Enter a valid 6-digit pincode." }, { status: 400 });
    }
    if (serviceAreas.some((area) => area.length > 100)) {
      return NextResponse.json(
        { error: "Each service area must be 100 characters or fewer." },
        { status: 400 }
      );
    }
    const cleanCity = city.trim();
    const cleanState = state.trim();
    if (
      !isValidInstructorLocation(cleanCity, cleanState) ||
      (cleanCity.toLocaleLowerCase() === "online" && teachingMode !== "Online")
    ) {
      return NextResponse.json(
        { error: "Choose a valid city and state from the location lists." },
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
      pricingUnit,
      sessionDurationMinutes:
        pricingUnit === "session" ? sessionDurationMinutes : null,
      teachingMode,
      city: cleanCity,
      state: cleanState,
      pincode,
      serviceAreas,
      categoryDetails: specialistDetails ? { details: specialistDetails } : {},
      availability: availability || "Flexible evenings & weekends",
      yearsExperience: Math.max(0, yearsExperience),
      languages: languages.length > 0 ? languages : ["English"],
      avatarUrl,
      skillIds,
      portfolioItems,
    });

    return NextResponse.json({
      tutor: saved.tutor,
      profileCreationBonus: saved.profileCreationBonus,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save tutor profile" },
      { status: 500 }
    );
  }
}
