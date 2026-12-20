import { NextRequest, NextResponse } from "next/server";
import {
  createStudentRequirement,
  getActiveUser,
  getBackendMode,
  listStudentRequestPage,
} from "@/lib/db";
import { parseIndianLocationLabel } from "@/lib/india-locations";
import { parseSkillIds } from "@/lib/skill-input";
import type { BudgetFrequency, ContactPreference, RequestMode } from "@/lib/types";

const CONTACT_PREFERENCES: ContactPreference[] = ["phone", "email", "whatsapp"];

function parseContactPreferences(value: unknown): ContactPreference[] | null {
  if (value === undefined) return ["phone", "email"];
  if (!Array.isArray(value) || value.length === 0 || value.length > 3) return null;
  const preferences = Array.from(new Set(value));
  if (
    preferences.some(
      (preference) =>
        typeof preference !== "string" ||
        !CONTACT_PREFERENCES.includes(preference as ContactPreference)
    )
  ) {
    return null;
  }
  return preferences as ContactPreference[];
}

export async function GET(req: NextRequest) {
  try {
    const user = await getActiveUser();
    const { searchParams } = new URL(req.url);
    const subject = searchParams.get("subject") ?? undefined;
    const mode = searchParams.get("mode") ?? undefined;
    const location = searchParams.get("location") ?? undefined;
    const query = searchParams.get("q") ?? undefined;
    const minBudgetRaw = searchParams.get("minBudget");
    const maxBudgetRaw = searchParams.get("maxBudget");

    const pageRaw = Number(searchParams.get("page") ?? 1);
    const pageSizeRaw = Number(searchParams.get("pageSize") ?? 12);
    const frequencyParam = searchParams.get("budgetFrequency");
    const budgetFrequency =
      frequencyParam === "Per Hour" ||
      frequencyParam === "Per Month" ||
      frequencyParam === "Fixed Project"
        ? frequencyParam
        : undefined;
    const skillNames = searchParams.getAll("skill");
    const nonHourlyBudget = searchParams.get("nonHourlyBudget") === "true";
    const result = await listStudentRequestPage(
      {
        subject,
        mode,
        location,
        query,
        minBudget: minBudgetRaw ? Number(minBudgetRaw) : undefined,
        maxBudget: maxBudgetRaw ? Number(maxBudgetRaw) : undefined,
        budgetFrequency,
        nonHourlyBudget,
        skillNames,
      },
      user?.id,
      Number.isFinite(pageRaw) ? pageRaw : 1,
      Number.isFinite(pageSizeRaw) ? pageSizeRaw : 12
    );

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch student requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    const authenticatedUser = getBackendMode() === "supabase" ? user : null;
    if (authenticatedUser?.account_status === "suspended") {
      return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
    }
    if (authenticatedUser && authenticatedUser.role !== "student") {
      return NextResponse.json(
        { error: "Only learner accounts can post requirements." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const fullName = String(body.fullName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = String(body.email ?? "").trim();
    const city = String(body.city ?? "").trim();
    const mode = String(body.mode ?? "Online") as RequestMode;
    const headline = String(body.headline ?? "").trim();
    const description = String(body.description ?? "").trim();
    const budgetAmount = Number(body.budgetAmount);
    const budgetFrequency = String(body.budgetFrequency ?? "Per Hour") as BudgetFrequency;
    const contactPreferences = parseContactPreferences(body.contactPreferences);
    const preferredTimings = String(body.preferredTimings ?? "").trim();
    const level = String(body.level ?? "").trim();
    const subjectsRaw = Array.isArray(body.subjects)
      ? body.subjects
      : String(body.subjects ?? "")
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
    const parsedSkillIds = parseSkillIds(body.skillIds);
    if (parsedSkillIds === null) {
      return NextResponse.json({ error: "Invalid skill selections." }, { status: 400 });
    }

    const subjects = subjectsRaw.map((subject: unknown) =>
      typeof subject === "string" ? subject.trim() : ""
    );
    if (
      !fullName ||
      fullName.length > 100 ||
      !phone ||
      phone.length > 32 ||
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !headline ||
      headline.length > 140 ||
      !description ||
      description.length > 3000 ||
      subjects.length === 0 ||
      subjects.length > 20 ||
      subjects.some((subject: string) => !subject || subject.length > 80)
    ) {
      return NextResponse.json(
        { error: "Check the required contact and requirement fields, then try again." },
        { status: 400 }
      );
    }

    if (
      !["Online", "In-Person", "Hybrid"].includes(mode) ||
      !["Per Hour", "Per Month", "Fixed Project"].includes(budgetFrequency)
    ) {
      return NextResponse.json({ error: "Choose a valid mode and budget frequency." }, { status: 400 });
    }
    let resolvedCity = "Online";
    if (mode === "Online") {
      if (city && city.toLocaleLowerCase() !== "online") {
        return NextResponse.json(
          { error: "Online learning does not need a city or state." },
          { status: 400 }
        );
      }
    } else {
      const location = parseIndianLocationLabel(city);
      if (!location) {
        return NextResponse.json(
          { error: "Choose a valid city and state from the location lists." },
          { status: 400 }
        );
      }
      resolvedCity = `${location.city}, ${location.state}`;
    }
    if (!contactPreferences) {
      return NextResponse.json(
        { error: "Choose at least one valid contact preference." },
        { status: 400 }
      );
    }
    if (!/^[+()\d.\-\s]{7,32}$/.test(phone) || phone.replace(/\D/g, "").length < 7) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }
    if (city.length > 100 || preferredTimings.length > 200 || level.length > 100) {
      return NextResponse.json(
        { error: "Location, schedule, or skill level exceeds the allowed length." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(budgetAmount) || budgetAmount <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid budget amount in INR." },
        { status: 400 }
      );
    }

    const created = await createStudentRequirement({
      learnerUserId: authenticatedUser?.id ?? null,
      fullName,
      phone,
      email,
      city: resolvedCity,
      mode,
      subjects,
      headline,
      description,
      budgetAmount,
      budgetFrequency,
      preferredTimings,
      level,
      contactPreferences,
      skillIds: parsedSkillIds,
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create requirement" },
      { status: 500 }
    );
  }
}
