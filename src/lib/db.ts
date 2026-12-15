import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  createSeedData,
  DEMO_TUTOR_USER_ID,
  type LocalDatabaseState,
} from "./seed-data";
import {
  calculateUnlockCost,
  maskEmailAddress,
  maskPhoneNumber,
  roundToOneDecimal,
} from "./pricing";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "./supabase/server";
import type {
  BudgetFrequency,
  CreditTransaction,
  InstructorPortfolioItem,
  InstructorPricingUnit,
  LearningCatalog,
  RequestMode,
  StudentRequestPublic,
  TeachingMode,
  TutorInquiry,
  TutorProfile,
  UserProfile,
} from "./types";

const DATA_DIR = path.join(process.cwd(), ".chalkup-data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const LOCAL_AVATAR_DIR = path.join(process.cwd(), "public", "uploads", "avatars");

let writeQueue: Promise<void> = Promise.resolve();

async function ensureLocalDbFile(): Promise<LocalDatabaseState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let raw: string;
  try {
    raw = await fs.readFile(DB_FILE, "utf8");
  } catch (error) {
    if (
      !error ||
      typeof error !== "object" ||
      !("code" in error) ||
      error.code !== "ENOENT"
    ) {
      throw error;
    }

    const seed = createSeedData();
    await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }

  return JSON.parse(raw) as LocalDatabaseState;
}

async function readLocalDb(): Promise<LocalDatabaseState> {
  return ensureLocalDbFile();
}

async function withLocalDbWrite<T>(
  mutator: (db: LocalDatabaseState) => Promise<T> | T
): Promise<T> {
  let result!: T;
  const run = writeQueue.then(async () => {
    const db = await ensureLocalDbFile();
    result = await mutator(db);
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmpFile, DB_FILE);
  });
  writeQueue = run.catch(() => {});
  await run;
  return result;
}

export function getBackendMode(): "supabase" | "local" {
  return isSupabaseServerConfigured() ? "supabase" : "local";
}

export async function getLearningCatalog(): Promise<LearningCatalog> {
  if (!isSupabaseServerConfigured()) {
    return { categories: [], status: "local-demo" };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw new Error("Supabase is configured but the server admin client is unavailable.");
  }

  const { data: categoryRows, error: categoriesError } = await admin
    .from("learning_categories")
    .select("id, slug, name, description, display_order")
    .eq("is_active", true)
    .order("display_order")
    .order("name");

  if (categoriesError) {
    if (
      categoriesError.code === "PGRST205" ||
      categoriesError.code === "42P01"
    ) {
      return { categories: [], status: "migration-required" };
    }
    throw new Error(`Supabase learning categories query failed: ${categoriesError.message}`);
  }

  const categories = categoryRows ?? [];
  if (categories.length === 0) {
    return { categories: [], status: "ready" };
  }

  const { data: skillRows, error: skillsError } = await admin
    .from("learning_skills")
    .select("id, category_id, slug, name, description, display_order")
    .eq("is_active", true)
    .in(
      "category_id",
      categories.map((category) => category.id)
    )
    .order("display_order")
    .order("name");

  if (skillsError) {
    if (skillsError.code === "PGRST205" || skillsError.code === "42P01") {
      return { categories: [], status: "migration-required" };
    }
    throw new Error(`Supabase learning skills query failed: ${skillsError.message}`);
  }

  return {
    status: "ready",
    categories: categories.map((category) => ({
      ...category,
      skills: (skillRows ?? []).filter((skill) => skill.category_id === category.id),
    })),
  };
}

export const SHARED_USER_ID = DEMO_TUTOR_USER_ID;

export async function getActiveUser(): Promise<UserProfile | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError) {
      if (authError.name === "AuthSessionMissingError") return null;
      throw new Error(`Supabase authentication lookup failed: ${authError.message}`);
    }
    if (!authUser) return null;

    const admin = createSupabaseAdminClient();
    if (!admin) return null;

    const { data: profile, error } = await admin
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase profiles query failed: ${error.message}`);
    }
    if (!profile) {
      throw new Error(
        "Your account profile was not created. Apply Supabase migration 003_auth.sql and sign in again."
      );
    }

    return {
      ...profile,
      credits_balance: Number(profile.credits_balance),
    };
  }

  const db = await readLocalDb();
  const found =
    db.profiles.find((p) => p.id === SHARED_USER_ID) ?? db.profiles[0] ?? null;
  return found
    ? { ...found, credits_balance: roundToOneDecimal(found.credits_balance) }
    : null;
}

export async function listStudentRequests(
  filters: {
    subject?: string;
    mode?: string;
    location?: string;
    minBudget?: number;
    maxBudget?: number;
    query?: string;
  } = {},
  viewerUserId?: string | null
): Promise<StudentRequestPublic[]> {
  let rawRequests: LocalDatabaseState["student_requests"] = [];
  let unlockedSet = new Set<string>();
  const contactMap = new Map<string, { full_name: string; phone: string; email: string }>();

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: rows, error: requestsError } = await admin
      .from("student_requests")
      .select("*")
      .eq("status", "open")
      .order("created_at", { ascending: false });
    if (requestsError) {
      throw new Error(`Supabase student requests query failed: ${requestsError.message}`);
    }

    rawRequests = (rows ?? []).map((r) => ({
      ...r,
      budget_amount: Number(r.budget_amount),
      unlock_cost: Number(r.unlock_cost),
    }));

    if (viewerUserId) {
      const { data: unlocks, error: unlocksError } = await admin
        .from("unlocked_contacts")
        .select("request_id")
        .eq("tutor_id", viewerUserId);
      if (unlocksError) {
        throw new Error(`Supabase unlocked contacts query failed: ${unlocksError.message}`);
      }
      unlockedSet = new Set((unlocks ?? []).map((u) => u.request_id));
    }

    // Fetch contacts server-side ONLY to produce masked previews and reveal unlocked ones
    const { data: contacts, error: contactsError } = await admin
      .from("student_private_contacts")
      .select("request_id, full_name, phone, email");
    if (contactsError) {
      throw new Error(`Supabase student contacts query failed: ${contactsError.message}`);
    }

    for (const c of contacts ?? []) {
      contactMap.set(c.request_id, {
        full_name: c.full_name,
        phone: c.phone,
        email: c.email,
      });
    }
  } else {
    const db = await readLocalDb();
    rawRequests = [...db.student_requests].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    if (viewerUserId) {
      unlockedSet = new Set(
        db.unlocked_contacts
          .filter((u) => u.tutor_id === viewerUserId)
          .map((u) => u.request_id)
      );
    }
    for (const c of db.student_private_contacts) {
      contactMap.set(c.request_id, {
        full_name: c.full_name,
        phone: c.phone,
        email: c.email,
      });
    }
  }

  const normalizedQuery = filters.query?.trim().toLowerCase() ?? "";
  const normalizedSubject = filters.subject?.trim().toLowerCase() ?? "";
  const normalizedLocation = filters.location?.trim().toLowerCase() ?? "";
  const normalizedMode = filters.mode?.trim().toLowerCase() ?? "";

  return rawRequests
    .filter((req) => {
      if (normalizedSubject && normalizedSubject !== "all") {
        const matchesSubject = req.subjects.some((s) =>
          s.toLowerCase().includes(normalizedSubject)
        );
        if (!matchesSubject) return false;
      }
      if (normalizedMode && normalizedMode !== "all") {
        if (normalizedMode === "online" && req.mode !== "Online" && req.mode !== "Hybrid") {
          return false;
        }
        if (
          normalizedMode === "in-person" &&
          req.mode !== "In-Person" &&
          req.mode !== "Hybrid"
        ) {
          return false;
        }
      }
      if (normalizedLocation && normalizedLocation !== "all") {
        if (!req.city.toLowerCase().includes(normalizedLocation)) return false;
      }
      if (typeof filters.minBudget === "number" && filters.minBudget > 0) {
        if (req.budget_amount < filters.minBudget) return false;
      }
      if (typeof filters.maxBudget === "number" && filters.maxBudget > 0) {
        if (req.budget_amount > filters.maxBudget) return false;
      }
      if (normalizedQuery) {
        const haystack = [
          req.headline,
          req.description,
          req.student_display_name,
          req.city,
          req.subjects.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    })
    .map((req) => {
      const contact = contactMap.get(req.id);
      const isUnlocked = unlockedSet.has(req.id);
      return {
        ...req,
        is_unlocked: isUnlocked,
        masked_phone: contact ? maskPhoneNumber(contact.phone) : "+91 98XXX-XXX00",
        masked_email: contact ? maskEmailAddress(contact.email) : "s****@email.com",
        unlocked_contact: isUnlocked && contact ? contact : null,
      };
    });
}

export async function getStudentRequestById(
  requestId: string,
  viewerUserId?: string | null
): Promise<StudentRequestPublic | null> {
  const all = await listStudentRequests({}, viewerUserId);
  return all.find((r) => r.id === requestId) ?? null;
}

export async function createStudentRequirement(input: {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  mode: RequestMode;
  subjects: string[];
  headline: string;
  description: string;
  budgetAmount: number;
  budgetFrequency: BudgetFrequency;
  preferredTimings?: string;
  level?: string;
  skillIds?: string[];
}): Promise<StudentRequestPublic> {
  const nameParts = input.fullName.trim().split(/\s+/);
  const displayName =
    nameParts.length > 1
      ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0].toUpperCase()}.`
      : nameParts[0] || "Student";

  const budgetAmount = roundToOneDecimal(input.budgetAmount);
  const unlockCost = calculateUnlockCost(budgetAmount, input.budgetFrequency);
  const cleanCity = input.mode === "Online" && !input.city.trim() ? "Online" : input.city.trim();

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    if (input.skillIds && input.skillIds.length > 0) {
      const { data: requestId, error: createError } = await admin.rpc(
        "create_student_requirement_with_skills",
        {
          p_display_name: displayName,
          p_city: cleanCity,
          p_mode: input.mode,
          p_subjects: input.subjects,
          p_headline: input.headline.trim(),
          p_description: input.description.trim(),
          p_budget_amount: budgetAmount,
          p_budget_frequency: input.budgetFrequency,
          p_unlock_cost: unlockCost,
          p_preferred_timings:
            input.preferredTimings?.trim() || "Flexible evenings & weekends",
          p_level: input.level?.trim() || "Custom",
          p_contact_full_name: input.fullName.trim(),
          p_contact_phone: input.phone.trim(),
          p_contact_email: input.email.trim(),
          p_skill_ids: input.skillIds,
        }
      );

      if (createError || typeof requestId !== "string") {
        throw new Error(
          `Supabase requirement creation failed: ${createError?.message ?? "No requirement ID returned"}`
        );
      }

      const { data: reqRow, error: requestError } = await admin
        .from("student_requests")
        .select("*")
        .eq("id", requestId)
        .single();
      if (requestError || !reqRow) {
        throw new Error(
          `Supabase created requirement lookup failed: ${requestError?.message ?? "Requirement not found"}`
        );
      }

      return {
        ...reqRow,
        budget_amount: Number(reqRow.budget_amount),
        unlock_cost: Number(reqRow.unlock_cost),
        is_unlocked: false,
        masked_phone: maskPhoneNumber(input.phone),
        masked_email: maskEmailAddress(input.email),
        unlocked_contact: null,
      };
    }

    const { data: reqRow, error: reqErr } = await admin
      .from("student_requests")
      .insert({
        student_display_name: displayName,
        city: cleanCity,
        mode: input.mode,
        subjects: input.subjects,
        headline: input.headline.trim(),
        description: input.description.trim(),
        budget_amount: budgetAmount,
        budget_frequency: input.budgetFrequency,
        unlock_cost: unlockCost,
        preferred_timings: input.preferredTimings?.trim() || "Flexible evenings & weekends",
        level: input.level?.trim() || "Custom",
      })
      .select("*")
      .single();

    if (reqErr || !reqRow) {
      throw new Error(reqErr?.message || "Failed to publish student requirement");
    }

    const { error: contactErr } = await admin.from("student_private_contacts").insert({
      request_id: reqRow.id,
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
    });

    if (contactErr) {
      throw new Error(contactErr.message);
    }

    return {
      ...reqRow,
      budget_amount: Number(reqRow.budget_amount),
      unlock_cost: Number(reqRow.unlock_cost),
      is_unlocked: false,
      masked_phone: maskPhoneNumber(input.phone),
      masked_email: maskEmailAddress(input.email),
      unlocked_contact: null,
    };
  }

  return withLocalDbWrite((db) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const newReq = {
      id,
      student_display_name: displayName,
      city: cleanCity,
      mode: input.mode,
      subjects: input.subjects,
      headline: input.headline.trim(),
      description: input.description.trim(),
      budget_amount: budgetAmount,
      budget_frequency: input.budgetFrequency,
      unlock_cost: unlockCost,
      preferred_timings: input.preferredTimings?.trim() || "Flexible evenings & weekends",
      level: input.level?.trim() || "Custom",
      status: "open" as const,
      created_at: createdAt,
    };
    db.student_requests.unshift(newReq);
    db.student_private_contacts.push({
      request_id: id,
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
    });

    return {
      ...newReq,
      is_unlocked: false,
      masked_phone: maskPhoneNumber(input.phone),
      masked_email: maskEmailAddress(input.email),
      unlocked_contact: null,
    };
  });
}

export type UnlockContactResult =
  | {
      status: "unlocked" | "already_unlocked";
      credits_spent: number;
      new_balance: number;
      contact: { full_name: string; phone: string; email: string };
    }
  | {
      status: "insufficient_credits";
      required: number;
      balance: number;
    };

export async function unlockStudentContact(
  tutorUserId: string,
  requestId: string
): Promise<UnlockContactResult> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin.rpc("unlock_student_contact", {
      p_tutor_id: tutorUserId,
      p_request_id: requestId,
    });
    if (error) {
      throw new Error(error.message);
    }
    return data as UnlockContactResult;
  }

  return withLocalDbWrite((db) => {
    const profile = db.profiles.find((p) => p.id === tutorUserId);
    if (!profile) {
      throw new Error("Tutor account not found");
    }

    const request = db.student_requests.find((r) => r.id === requestId);
    if (!request) {
      throw new Error("Student requirement not found");
    }

    const contact = db.student_private_contacts.find((c) => c.request_id === requestId);
    if (!contact) {
      throw new Error("Student contact record missing");
    }

    const existingUnlock = db.unlocked_contacts.find(
      (u) => u.tutor_id === tutorUserId && u.request_id === requestId
    );

    if (existingUnlock) {
      return {
        status: "already_unlocked",
        credits_spent: 0,
        new_balance: roundToOneDecimal(profile.credits_balance),
        contact: {
          full_name: contact.full_name,
          phone: contact.phone,
          email: contact.email,
        },
      };
    }

    const currentBalance = roundToOneDecimal(profile.credits_balance);
    const cost = roundToOneDecimal(request.unlock_cost);

    if (currentBalance < cost) {
      return {
        status: "insufficient_credits",
        required: cost,
        balance: currentBalance,
      };
    }

    const newBalance = roundToOneDecimal(currentBalance - cost);
    profile.credits_balance = newBalance;

    db.unlocked_contacts.push({
      id: crypto.randomUUID(),
      tutor_id: tutorUserId,
      request_id: requestId,
      credits_spent: cost,
      created_at: new Date().toISOString(),
    });

    db.credit_transactions.unshift({
      id: crypto.randomUUID(),
      user_id: tutorUserId,
      type: "lead_unlock",
      amount_credits: -cost,
      amount_inr: 0,
      pack_name: null,
      description: `Unlocked contact for: ${request.headline.slice(0, 72)}`,
      razorpay_order_id: null,
      razorpay_payment_id: null,
      status: "completed",
      created_at: new Date().toISOString(),
    });

    return {
      status: "unlocked",
      credits_spent: cost,
      new_balance: newBalance,
      contact: {
        full_name: contact.full_name,
        phone: contact.phone,
        email: contact.email,
      },
    };
  });
}

export async function recordCreditPurchase(params: {
  userId: string;
  credits: number;
  amountInr: number;
  packName: string;
  orderId: string;
  paymentId: string;
}): Promise<{ status: string; new_balance: number }> {
  const credits = roundToOneDecimal(params.credits);
  const amountInr = roundToOneDecimal(params.amountInr);

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin.rpc("record_credit_purchase", {
      p_user_id: params.userId,
      p_credits: credits,
      p_amount_inr: amountInr,
      p_pack_name: params.packName,
      p_order_id: params.orderId,
      p_payment_id: params.paymentId,
    });
    if (error) throw new Error(error.message);
    return data as { status: string; new_balance: number };
  }

  return withLocalDbWrite((db) => {
    const profile = db.profiles.find((p) => p.id === params.userId);
    if (!profile) {
      throw new Error("User profile not found");
    }

    const duplicate = db.credit_transactions.find(
      (t) => t.razorpay_payment_id === params.paymentId && t.status === "completed"
    );
    if (duplicate) {
      return {
        status: "already_recorded",
        new_balance: roundToOneDecimal(profile.credits_balance),
      };
    }

    const newBalance = roundToOneDecimal(profile.credits_balance + credits);
    profile.credits_balance = newBalance;

    db.credit_transactions.unshift({
      id: crypto.randomUUID(),
      user_id: params.userId,
      type: "credit_purchase",
      amount_credits: credits,
      amount_inr: amountInr,
      pack_name: params.packName,
      description: `Purchased ${params.packName} (${credits} Credits for ₹${amountInr})`,
      razorpay_order_id: params.orderId,
      razorpay_payment_id: params.paymentId,
      status: "completed",
      created_at: new Date().toISOString(),
    });

    return {
      status: "credited",
      new_balance: newBalance,
    };
  });
}

export async function listCreditTransactions(
  userId: string
): Promise<CreditTransaction[]> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin
      .from("credit_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) {
      throw new Error(`Supabase credit transactions query failed: ${error.message}`);
    }
    return (data ?? []).map((tx) => ({
      ...tx,
      amount_credits: Number(tx.amount_credits),
      amount_inr: Number(tx.amount_inr),
    }));
  }

  const db = await readLocalDb();
  return db.credit_transactions
    .filter((tx) => tx.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function listTutors(
  filters: {
    subject?: string;
    mode?: string;
    city?: string;
    maxFee?: number;
    query?: string;
  } = {}
): Promise<TutorProfile[]> {
  let tutors: TutorProfile[] = [];

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin
      .from("tutor_profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      throw new Error(`Supabase tutor profiles query failed: ${error.message}`);
    }
    tutors = (data ?? []).map((t) => ({
      ...t,
      hourly_fee: Number(t.hourly_fee),
      rating: Number(t.rating),
    }));
    if (tutors.length > 0) {
      const { data: reviewRows, error: reviewError } = await admin
        .from("tutor_reviews")
        .select("tutor_id, rating")
        .eq("moderation_status", "approved")
        .in(
          "tutor_id",
          tutors.map((tutor) => tutor.id)
        );
      if (reviewError) {
        throw new Error(`Supabase approved tutor reviews query failed: ${reviewError.message}`);
      }

      const reviewTotals = new Map<string, { count: number; total: number }>();
      for (const review of reviewRows ?? []) {
        const total = reviewTotals.get(review.tutor_id) ?? { count: 0, total: 0 };
        total.count += 1;
        total.total += review.rating;
        reviewTotals.set(review.tutor_id, total);
      }
      tutors = tutors.map((tutor) => {
        const total = reviewTotals.get(tutor.id);
        return {
          ...tutor,
          rating: total ? total.total / total.count : 0,
          reviews_count: total?.count ?? 0,
        };
      });
    }
  } else {
    const db = await readLocalDb();
    tutors = db.tutor_profiles.map((tutor) => ({
      ...tutor,
      rating: 0,
      reviews_count: 0,
      verified: false,
      verification_statuses: [],
    }));
  }

  if (isSupabaseServerConfigured() && tutors.length > 0) {
    const admin = createSupabaseAdminClient()!;
    const { data: verificationRows, error: verificationError } = await admin
      .from("instructor_verifications")
      .select("instructor_profile_id, verification_type, status")
      .eq("status", "verified")
      .in(
        "instructor_profile_id",
        tutors.map((tutor) => tutor.id)
      );
    if (verificationError) {
      throw new Error(`Supabase instructor verifications query failed: ${verificationError.message}`);
    }

    const verificationsByTutor = new Map<string, NonNullable<TutorProfile["verification_statuses"]>>();
    for (const verification of verificationRows ?? []) {
      const current = verificationsByTutor.get(verification.instructor_profile_id) ?? [];
      current.push({
        verification_type: verification.verification_type,
        status: verification.status,
      });
      verificationsByTutor.set(verification.instructor_profile_id, current);
    }
    tutors = tutors.map((tutor) => ({
      ...tutor,
      verification_statuses: verificationsByTutor.get(tutor.id) ?? [],
    }));
  }

  tutors.sort(
    (a, b) =>
      (b.verification_statuses?.length ?? 0) - (a.verification_statuses?.length ?? 0) ||
      b.rating - a.rating
  );

  const q = filters.query?.trim().toLowerCase() ?? "";
  const subj = filters.subject?.trim().toLowerCase() ?? "";
  const mode = filters.mode?.trim().toLowerCase() ?? "";
  const city = filters.city?.trim().toLowerCase() ?? "";

  return tutors.filter((t) => {
    if (subj && subj !== "all") {
      if (!t.subjects.some((s) => s.toLowerCase().includes(subj))) return false;
    }
    if (mode && mode !== "all") {
      if (mode === "online" && t.teaching_mode !== "Online" && t.teaching_mode !== "Both") {
        return false;
      }
      if (mode === "in-person" && t.teaching_mode !== "In-Person" && t.teaching_mode !== "Both") {
        return false;
      }
    }
    if (city && city !== "all") {
      if (!t.city.toLowerCase().includes(city)) return false;
    }
    if (typeof filters.maxFee === "number" && filters.maxFee > 0) {
      if (t.hourly_fee > filters.maxFee) return false;
    }
    if (q) {
      const hay = [t.full_name, t.headline, t.bio, t.city, t.subjects.join(" "), t.education]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getTutorBySlug(slug: string): Promise<TutorProfile | null> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: tutor, error: tutorError } = await admin
      .from("tutor_profiles")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (tutorError) {
      throw new Error(`Supabase tutor lookup failed: ${tutorError.message}`);
    }
    if (!tutor) return null;

    const { data: reviews, error: reviewsError } = await admin
      .from("tutor_reviews")
      .select("*")
      .eq("tutor_id", tutor.id)
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false });
    if (reviewsError) {
      throw new Error(`Supabase tutor reviews query failed: ${reviewsError.message}`);
    }
    const [{ data: verificationRows, error: verificationError }, { data: portfolioRows, error: portfolioError }] =
      await Promise.all([
        admin
          .from("instructor_verifications")
          .select("verification_type, status")
          .eq("instructor_profile_id", tutor.id),
        admin
          .from("instructor_portfolio_items")
          .select("id, media_type, external_url, caption")
          .eq("instructor_profile_id", tutor.id)
          .order("display_order"),
      ]);
    if (verificationError) {
      throw new Error(`Supabase instructor verifications query failed: ${verificationError.message}`);
    }
    if (portfolioError) {
      throw new Error(`Supabase instructor portfolio query failed: ${portfolioError.message}`);
    }

    return {
      ...tutor,
      hourly_fee: Number(tutor.hourly_fee),
      rating:
        reviews && reviews.length > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
          : 0,
      reviews_count: reviews?.length ?? 0,
      reviews: reviews ?? [],
      verification_statuses: verificationRows ?? [],
      portfolio_items: portfolioRows ?? [],
    };
  }

  const db = await readLocalDb();
  const tutor = db.tutor_profiles.find((t) => t.slug === slug);
  if (!tutor) return null;
  return {
    ...tutor,
    rating: 0,
    reviews_count: 0,
    verified: false,
    verification_statuses: [],
    reviews: [],
  };
}

export async function getTutorByUserId(userId: string): Promise<TutorProfile | null> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: tutor, error } = await admin
      .from("tutor_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase tutor lookup failed: ${error.message}`);
    }
    if (!tutor) return null;
    const { data: portfolioItems, error: portfolioError } = await admin
      .from("instructor_portfolio_items")
      .select("id, media_type, external_url, caption")
      .eq("instructor_profile_id", tutor.id)
      .order("display_order");
    if (portfolioError) {
      throw new Error(`Supabase instructor portfolio query failed: ${portfolioError.message}`);
    }
    return {
      ...tutor,
      hourly_fee: Number(tutor.hourly_fee),
      rating: Number(tutor.rating),
      portfolio_items: portfolioItems ?? [],
    };
  }

  const db = await readLocalDb();
  return db.tutor_profiles.find((t) => t.user_id === userId) ?? null;
}

export async function upsertTutorProfile(
  userId: string,
  input: {
    fullName: string;
    headline: string;
    bio: string;
    education: string;
    subjects: string[];
    hourlyFee: number;
    pricingUnit: InstructorPricingUnit;
    sessionDurationMinutes: number | null;
    teachingMode: TeachingMode;
    city: string;
    state: string;
    pincode: string;
    serviceAreas: string[];
    categoryDetails: Record<string, string>;
    availability: string;
    yearsExperience: number;
    languages: string[];
    avatarUrl?: string | null;
    skillIds?: string[];
    portfolioItems?: InstructorPortfolioItem[];
  }
): Promise<TutorProfile> {
  const baseSlug = input.fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const existing = await getTutorByUserId(userId);
    const slug = existing?.slug || `${baseSlug}-${userId.slice(0, 6)}`;

    const payload = {
      user_id: userId,
      slug,
      full_name: input.fullName.trim(),
      headline: input.headline.trim(),
      bio: input.bio.trim(),
      education: input.education.trim(),
      subjects: input.subjects,
      hourly_fee: roundToOneDecimal(input.hourlyFee),
      pricing_unit: input.pricingUnit,
      session_duration_minutes: input.sessionDurationMinutes,
      teaching_mode: input.teachingMode,
      city: input.city.trim(),
      state: input.state.trim() || null,
      pincode: input.pincode.trim() || null,
      service_areas: input.serviceAreas,
      category_details: input.categoryDetails,
      availability: input.availability.trim(),
      years_experience: input.yearsExperience,
      languages: input.languages,
      avatar_url: input.avatarUrl !== undefined ? input.avatarUrl : existing?.avatar_url ?? null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await admin
      .from("tutor_profiles")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error || !data) throw new Error(error?.message || "Failed to save tutor profile");
    if (input.skillIds !== undefined) {
      const { error: skillsError } = await admin.rpc("replace_instructor_skills", {
        p_user_id: userId,
        p_skill_ids: input.skillIds,
      });
      if (skillsError) {
        throw new Error(`Supabase instructor skills update failed: ${skillsError.message}`);
      }
    }
    if (input.portfolioItems !== undefined) {
      const { error: portfolioError } = await admin.rpc("replace_instructor_portfolio", {
        p_user_id: userId,
        p_items: input.portfolioItems,
      });
      if (portfolioError) {
        throw new Error(`Supabase instructor portfolio update failed: ${portfolioError.message}`);
      }
    }
    return {
      ...data,
      hourly_fee: Number(data.hourly_fee),
      rating: Number(data.rating),
    };
  }

  return withLocalDbWrite((db) => {
    const now = new Date().toISOString();
    const existingIndex = db.tutor_profiles.findIndex((t) => t.user_id === userId);
    const profile = db.profiles.find((p) => p.id === userId);
    if (profile) {
      profile.full_name = input.fullName.trim();
      if (input.avatarUrl !== undefined) {
        profile.avatar_url = input.avatarUrl;
      }
    }

    if (existingIndex >= 0) {
      const existing = db.tutor_profiles[existingIndex];
      const updated: TutorProfile = {
        ...existing,
        full_name: input.fullName.trim(),
        headline: input.headline.trim(),
        bio: input.bio.trim(),
        education: input.education.trim(),
        subjects: input.subjects,
        hourly_fee: roundToOneDecimal(input.hourlyFee),
        pricing_unit: input.pricingUnit,
        session_duration_minutes: input.sessionDurationMinutes,
        teaching_mode: input.teachingMode,
        city: input.city.trim(),
        state: input.state.trim() || null,
        pincode: input.pincode.trim() || null,
        service_areas: input.serviceAreas,
        category_details: input.categoryDetails,
        availability: input.availability.trim(),
        years_experience: input.yearsExperience,
        languages: input.languages,
        portfolio_items: input.portfolioItems ?? existing.portfolio_items ?? [],
        avatar_url:
          input.avatarUrl !== undefined ? input.avatarUrl : existing.avatar_url ?? null,
        updated_at: now,
      };
      db.tutor_profiles[existingIndex] = updated;
      return updated;
    }

    const created: TutorProfile = {
      id: crypto.randomUUID(),
      user_id: userId,
      slug: `${baseSlug}-${userId.slice(0, 6)}`,
      full_name: input.fullName.trim(),
      headline: input.headline.trim(),
      bio: input.bio.trim(),
      education: input.education.trim(),
      subjects: input.subjects,
      hourly_fee: roundToOneDecimal(input.hourlyFee),
      pricing_unit: input.pricingUnit,
      session_duration_minutes: input.sessionDurationMinutes,
      teaching_mode: input.teachingMode,
      city: input.city.trim(),
      state: input.state.trim() || null,
      pincode: input.pincode.trim() || null,
      service_areas: input.serviceAreas,
      category_details: input.categoryDetails,
      availability: input.availability.trim(),
      years_experience: input.yearsExperience,
      rating: 4.9,
      reviews_count: 0,
      verified: false,
      avatar_url: input.avatarUrl ?? null,
      languages: input.languages,
      portfolio_items: input.portfolioItems ?? [],
      created_at: now,
      updated_at: now,
    };
    db.tutor_profiles.unshift(created);
    return created;
  });
}

export async function createTutorInquiry(input: {
  tutorId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  preferredMode: string;
  message: string;
}): Promise<TutorInquiry> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin
      .from("tutor_inquiries")
      .insert({
        tutor_id: input.tutorId,
        student_name: input.studentName.trim(),
        student_email: input.studentEmail.trim(),
        student_phone: input.studentPhone.trim(),
        preferred_mode: input.preferredMode,
        message: input.message.trim(),
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to send inquiry");
    return data;
  }

  return withLocalDbWrite((db) => {
    const inquiry: TutorInquiry = {
      id: crypto.randomUUID(),
      tutor_id: input.tutorId,
      student_name: input.studentName.trim(),
      student_email: input.studentEmail.trim(),
      student_phone: input.studentPhone.trim(),
      preferred_mode: input.preferredMode,
      message: input.message.trim(),
      created_at: new Date().toISOString(),
    };
    db.tutor_inquiries.unshift(inquiry);
    return inquiry;
  });
}

export async function saveTutorAvatarFile(
  userId: string,
  file: File
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const safeExt = ["png", "jpg", "jpeg", "webp"].includes(ext) ? ext : "png";
  const fileName = `${userId}-${Date.now()}.${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin.storage
      .from("tutor-avatars")
      .upload(fileName, buffer, {
        contentType: file.type || `image/${safeExt}`,
        upsert: true,
      });
    if (error) throw new Error(error.message);
    const { data } = admin.storage.from("tutor-avatars").getPublicUrl(fileName);
    return data.publicUrl;
  }

  await fs.mkdir(LOCAL_AVATAR_DIR, { recursive: true });
  const target = path.join(LOCAL_AVATAR_DIR, fileName);
  await fs.writeFile(target, buffer);
  return `/uploads/avatars/${fileName}`;
}
