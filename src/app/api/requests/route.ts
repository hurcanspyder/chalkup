import { NextRequest, NextResponse } from "next/server";
import {
  createStudentRequirement,
  getActiveUser,
  listStudentRequests,
} from "@/lib/db";
import { parseSkillIds } from "@/lib/skill-input";
import type { BudgetFrequency, RequestMode } from "@/lib/types";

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

    const requests = await listStudentRequests(
      {
        subject,
        mode,
        location,
        query,
        minBudget: minBudgetRaw ? Number(minBudgetRaw) : undefined,
        maxBudget: maxBudgetRaw ? Number(maxBudgetRaw) : undefined,
      },
      user?.id
    );

    return NextResponse.json({ requests });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch student requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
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

    if (!fullName || !phone || !email || !headline || !description || subjectsRaw.length === 0) {
      return NextResponse.json(
        { error: "Please fill in all required contact, subject, and requirement fields." },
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
      fullName,
      phone,
      email,
      city: mode === "Online" && !city ? "Online" : city || "Bengaluru",
      mode,
      subjects: subjectsRaw,
      headline,
      description,
      budgetAmount,
      budgetFrequency,
      preferredTimings,
      level,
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
