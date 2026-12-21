import { cache } from "react";
import { unstable_cache } from "next/cache";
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
import { normalizeCityName } from "./city-landings";
import { normalizeSubjectName } from "./subject-landings";
import type {
  AdminDashboardData,
  AdminLeadReportQueueItem,
  AdminReviewQueueItem,
  AdminVerificationQueueItem,
  BudgetFrequency,
  ContactPreference,
  CreditTransaction,
  InstructorDashboardData,
  InstructorLeadHistory,
  InstructorPortfolioItem,
  InstructorPricingUnit,
  LearnerRequirementDashboardEntry,
  LearningCatalog,
  MarketplaceNotification,
  PublicTutorPage,
  PublicTutorProfile,
  RequestMode,
  RequirementResponseSummary,
  SavedInstructorSummary,
  StudentRequestPage,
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

const PROFILE_CREATION_PROMOTION_KEY = "first_200_tutor_profiles_120_credits";
const PROFILE_CREATION_PROMOTION_CREDITS = 120;
const PROFILE_CREATION_PROMOTION_LIMIT = 200;

export interface ProfileCreationBonusResult {
  status: "awarded" | "already_awarded" | "campaign_full" | "not_eligible";
  new_balance: number;
}

export interface TutorProfileUpsertResult {
  tutor: TutorProfile;
  profileCreationBonus: ProfileCreationBonusResult;
}

function parseProfileCreationBonusResult(value: unknown): ProfileCreationBonusResult {
  if (typeof value !== "object" || value === null || !("status" in value) || !("new_balance" in value)) {
    throw new Error("Supabase returned an invalid profile creation bonus result.");
  }
  const status = value.status;
  const newBalance = Number(value.new_balance);
  if (
    (status !== "awarded" &&
      status !== "already_awarded" &&
      status !== "campaign_full" &&
      status !== "not_eligible") ||
    !Number.isFinite(newBalance)
  ) {
    throw new Error("Supabase returned an invalid profile creation bonus result.");
  }
  return {
    status,
    new_balance: roundToOneDecimal(newBalance),
  };
}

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

  const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
  const seed = createSeedData();
  return {
    ...seed,
    ...parsed,
    requirement_responses: parsed.requirement_responses ?? [],
    saved_instructors: parsed.saved_instructors ?? [],
    notifications: parsed.notifications ?? [],
    lead_reports: parsed.lead_reports ?? [],
    profile_views: parsed.profile_views ?? [],
    featured_instructors: parsed.featured_instructors ?? [],
  };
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

function awardLocalProfileCreationBonus(
  db: LocalDatabaseState,
  userId: string
): ProfileCreationBonusResult {
  const tutor = db.tutor_profiles.find((profile) => profile.user_id === userId);
  const profile = db.profiles.find((entry) => entry.id === userId);
  if (!tutor || !profile) throw new Error("Cannot award profile credits without a saved tutor account.");

  const existingAward = db.credit_transactions.find(
    (transaction) =>
      transaction.user_id === userId &&
      transaction.type === "bonus" &&
      transaction.pack_name === PROFILE_CREATION_PROMOTION_KEY &&
      transaction.status === "completed"
  );
  if (existingAward) {
    return {
      status: "already_awarded",
      new_balance: roundToOneDecimal(profile.credits_balance),
    };
  }

  if (new Date(tutor.created_at) < new Date(db.profile_creation_promotion_started_at)) {
    return {
      status: "not_eligible",
      new_balance: roundToOneDecimal(profile.credits_balance),
    };
  }

  const awardedCount = db.credit_transactions.filter(
    (transaction) =>
      transaction.type === "bonus" &&
      transaction.pack_name === PROFILE_CREATION_PROMOTION_KEY &&
      transaction.status === "completed"
  ).length;
  if (awardedCount >= PROFILE_CREATION_PROMOTION_LIMIT) {
    return {
      status: "campaign_full",
      new_balance: roundToOneDecimal(profile.credits_balance),
    };
  }
  if (profile.role !== "tutor" || profile.account_status === "suspended") {
    return {
      status: "not_eligible",
      new_balance: roundToOneDecimal(profile.credits_balance),
    };
  }

  const newBalance = roundToOneDecimal(
    profile.credits_balance + PROFILE_CREATION_PROMOTION_CREDITS
  );
  profile.credits_balance = newBalance;
  db.credit_transactions.unshift({
    id: crypto.randomUUID(),
    user_id: userId,
    type: "bonus",
    amount_credits: PROFILE_CREATION_PROMOTION_CREDITS,
    amount_inr: 0,
    pack_name: PROFILE_CREATION_PROMOTION_KEY,
    description: "First 200 instructor profile creation bonus",
    razorpay_order_id: null,
    razorpay_payment_id: null,
    status: "completed",
    created_at: new Date().toISOString(),
  });
  return { status: "awarded", new_balance: newBalance };
}

export function getBackendMode(): "supabase" | "local" {
  return isSupabaseServerConfigured() ? "supabase" : "local";
}

export function isAdminUser(user: UserProfile | null): boolean {
  if (!user || user.account_status === "suspended") return false;
  const allowedUserIds = (process.env.CHALKUP_ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowedUserIds.includes(user.id);
}

function isMissingMarketplaceMigration(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST202" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("account_status")) ||
    Boolean(error.message?.includes("featured_instructors"))
  );
}

export async function isWorkflowMigrationReady(): Promise<boolean> {
  if (!isSupabaseServerConfigured()) return false;
  const admin = createSupabaseAdminClient()!;
  const { error } = await admin.from("featured_instructors").select("instructor_profile_id").limit(0);
  if (!error) return true;
  if (isMissingMarketplaceMigration(error)) return false;
  throw new Error(`Supabase marketplace workflow schema check failed: ${error.message}`);
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  if (!isSupabaseServerConfigured()) {
    const db = await readLocalDb();
    return {
      total_accounts: db.profiles.length,
      suspended_accounts: db.profiles.filter((profile) => profile.account_status === "suspended").length,
      open_requirements: db.student_requests.filter((request) => request.status === "open").length,
      pending_reviews: [],
      pending_verifications: [],
      pending_reports: [],
    };
  }

  const admin = createSupabaseAdminClient()!;
  const [
    { count: totalAccounts, error: accountCountError },
    { count: suspendedAccounts, error: suspendedCountError },
    { count: openRequirements, error: requirementsCountError },
    { data: reviews, error: reviewsError },
    { data: verifications, error: verificationsError },
    { data: reports, error: reportsError },
  ] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "suspended"),
    admin.from("student_requests").select("id", { count: "exact", head: true }).eq("status", "open"),
    admin
      .from("tutor_reviews")
      .select("id, tutor_id, reviewer_name, reviewer_context, rating, comment, created_at")
      .eq("moderation_status", "pending")
      .order("created_at", { ascending: true })
      .limit(100),
    admin
      .from("instructor_verifications")
      .select("id, instructor_profile_id, verification_type, status, evidence_path, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100),
    admin
      .from("lead_reports")
      .select("id, requirement_id, reason, details, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100),
  ]);
  if (accountCountError) throw new Error(`Supabase account count failed: ${accountCountError.message}`);
  if (suspendedCountError) throw new Error(`Supabase suspended account count failed: ${suspendedCountError.message}`);
  if (requirementsCountError) throw new Error(`Supabase open requirement count failed: ${requirementsCountError.message}`);
  if (reviewsError) throw new Error(`Supabase review moderation queue failed: ${reviewsError.message}`);
  if (verificationsError) throw new Error(`Supabase verification queue failed: ${verificationsError.message}`);
  if (reportsError) throw new Error(`Supabase lead report queue failed: ${reportsError.message}`);

  const tutorIds = Array.from(new Set([
    ...(reviews ?? []).map((review) => review.tutor_id),
    ...(verifications ?? []).map((verification) => verification.instructor_profile_id),
  ]));
  const requirementIds = Array.from(new Set((reports ?? []).map((report) => report.requirement_id)));
  const [{ data: tutorProfiles, error: tutorProfilesError }, { data: requirementRows, error: requirementError }] =
    await Promise.all([
      tutorIds.length > 0
        ? admin.from("tutor_profiles").select("id, full_name, slug").in("id", tutorIds)
        : Promise.resolve({ data: [], error: null }),
      requirementIds.length > 0
        ? admin.from("student_requests").select("id, headline").in("id", requirementIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (tutorProfilesError) throw new Error(`Supabase moderation instructor lookup failed: ${tutorProfilesError.message}`);
  if (requirementError) throw new Error(`Supabase moderation requirement lookup failed: ${requirementError.message}`);

  const tutorsById = new Map((tutorProfiles ?? []).map((profile) => [profile.id, profile]));
  const requirementsById = new Map((requirementRows ?? []).map((request) => [request.id, request]));
  const pendingReviews: AdminReviewQueueItem[] = (reviews ?? []).flatMap((review) => {
    const tutor = tutorsById.get(review.tutor_id);
    if (!tutor) return [];
    return [{ ...review, tutor_name: tutor.full_name, tutor_slug: tutor.slug }];
  });
  const pendingVerifications: AdminVerificationQueueItem[] = (verifications ?? []).flatMap((verification) => {
    const tutor = tutorsById.get(verification.instructor_profile_id);
    if (!tutor) return [];
    return [{ ...verification, instructor_name: tutor.full_name }];
  });
  const pendingReports: AdminLeadReportQueueItem[] = (reports ?? []).flatMap((report) => {
    const requirement = requirementsById.get(report.requirement_id);
    if (!requirement) return [];
    return [{ ...report, headline: requirement.headline }];
  });

  return {
    total_accounts: totalAccounts ?? 0,
    suspended_accounts: suspendedAccounts ?? 0,
    open_requirements: openRequirements ?? 0,
    pending_reviews: pendingReviews,
    pending_verifications: pendingVerifications,
    pending_reports: pendingReports,
  };
}

export async function moderateTutorReview(
  reviewId: string,
  decision: "approved" | "rejected"
): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const { data, error } = await admin
    .from("tutor_reviews")
    .update({ moderation_status: decision })
    .eq("id", reviewId)
    .eq("moderation_status", "pending")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Supabase review moderation failed: ${error.message}`);
  if (!data) throw new Error("Pending review not found");
}

export async function moderateInstructorVerification(
  verificationId: string,
  decision: "verified" | "rejected"
): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const { data, error } = await admin
    .from("instructor_verifications")
    .update({
      status: decision,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", verificationId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Supabase instructor verification update failed: ${error.message}`);
  if (!data) throw new Error("Pending verification not found");
}

export async function updateLeadReportStatus(
  adminUserId: string,
  reportId: string,
  status: "reviewed" | "dismissed"
): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const { data, error } = await admin
    .from("lead_reports")
    .update({ status, reviewed_by: adminUserId, reviewed_at: new Date().toISOString() })
    .eq("id", reportId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Supabase lead report update failed: ${error.message}`);
  if (!data) throw new Error("Pending report not found");
}

export async function setAccountSuspension(
  adminUserId: string,
  userId: string,
  suspended: boolean,
  reason: string
): Promise<void> {
  if (adminUserId === userId && suspended) throw new Error("You cannot suspend your own admin account");
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const { data, error } = await admin
    .from("profiles")
    .update({
      account_status: suspended ? "suspended" : "active",
      suspension_reason: suspended ? reason.trim() || "Suspended by administrator" : null,
      suspended_at: suspended ? new Date().toISOString() : null,
      suspended_by: suspended ? adminUserId : null,
    })
    .eq("id", userId)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Supabase account suspension update failed: ${error.message}`);
  if (!data) throw new Error("Account not found");
}

export async function setInstructorFeatured(
  adminUserId: string,
  instructorProfileId: string,
  featured: boolean
): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const query = admin.from("featured_instructors");
  const { error } = featured
    ? await query.upsert(
        { instructor_profile_id: instructorProfileId, created_by: adminUserId },
        { onConflict: "instructor_profile_id" }
      )
    : await query.delete().eq("instructor_profile_id", instructorProfileId);
  if (error) throw new Error(`Supabase featured instructor update failed: ${error.message}`);
}

export async function setCategoryLeadPrice(
  adminUserId: string,
  categoryId: string,
  unlockCost: number
): Promise<void> {
  if (!Number.isFinite(unlockCost) || unlockCost <= 0) throw new Error("Unlock price must be greater than zero");
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client is unavailable");
  const { error } = await admin.from("category_lead_pricing").upsert(
    { category_id: categoryId, unlock_cost: roundToOneDecimal(unlockCost), updated_by: adminUserId, updated_at: new Date().toISOString() },
    { onConflict: "category_id" }
  );
  if (error) throw new Error(`Supabase category lead price update failed: ${error.message}`);
}

function toPublicTutorProfile(
  tutor: TutorProfile | PublicTutorProfile
): PublicTutorProfile {
  if ("user_id" in tutor) {
    const { user_id, pincode, ...publicProfile } = tutor;
    void user_id;
    void pincode;
    return publicProfile;
  }
  return tutor;
}

type StudentRequestRow = Omit<
  StudentRequestPublic,
  "is_unlocked" | "masked_phone" | "masked_email" | "unlocked_contact"
>;

function toPublicStudentRequest(
  row: StudentRequestRow,
  contact: { full_name: string; phone: string; email: string } | undefined,
  isUnlocked: boolean
): StudentRequestPublic {
  return {
    id: row.id,
    student_display_name: row.student_display_name,
    city: row.city,
    mode: row.mode,
    subjects: row.subjects,
    headline: row.headline,
    description: row.description,
    budget_amount: Number(row.budget_amount),
    budget_frequency: row.budget_frequency,
    unlock_cost: Number(row.unlock_cost),
    preferred_timings: row.preferred_timings,
    level: row.level,
    status: row.status,
    created_at: row.created_at,
    is_unlocked: isUnlocked,
    masked_phone: contact ? maskPhoneNumber(contact.phone) : "+91 98XXX-XXX00",
    masked_email: contact ? maskEmailAddress(contact.email) : "s****@email.com",
    unlocked_contact: isUnlocked && contact ? contact : null,
  };
}

export async function getLearningCatalog(): Promise<LearningCatalog> {
  if (!isSupabaseServerConfigured()) {
    return { categories: [], status: "local-demo" };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw new Error("Supabase is configured but the server admin client is unavailable.");
  }

  const [
    { data: categoryRows, error: categoriesError },
    { data: skillRows, error: skillsError },
  ] = await Promise.all([
    admin
      .from("learning_categories")
      .select("id, slug, name, description, display_order")
      .eq("is_active", true)
      .order("display_order")
      .order("name"),
    admin
      .from("learning_skills")
      .select("id, category_id, slug, name, description, display_order")
      .eq("is_active", true)
      .order("display_order")
      .order("name"),
  ]);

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

  if (skillsError) {
    if (skillsError.code === "PGRST205" || skillsError.code === "42P01") {
      return { categories: [], status: "migration-required" };
    }
    throw new Error(`Supabase learning skills query failed: ${skillsError.message}`);
  }

  const activeSkills = skillRows ?? [];
  return {
    status: "ready",
    categories: categories.map((category) => ({
      ...category,
      skills: activeSkills.filter((skill) => skill.category_id === category.id),
    })),
  };
}

const getCachedSupabaseLearningCatalog = unstable_cache(
  getLearningCatalog,
  ["public-learning-catalog"],
  { revalidate: 60 }
);

export async function getCachedLearningCatalog(): Promise<LearningCatalog> {
  if (!isSupabaseServerConfigured()) {
    return getLearningCatalog();
  }
  return getCachedSupabaseLearningCatalog();
}

export const SHARED_USER_ID = DEMO_TUTOR_USER_ID;

export const getActiveUser = cache(async (): Promise<UserProfile | null> => {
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
      .select("id, full_name, email, role, credits_balance, avatar_url, account_status, suspension_reason, created_at")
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
});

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
      .select(
        "id, student_display_name, city, mode, subjects, headline, description, budget_amount, budget_frequency, unlock_cost, preferred_timings, level, status, created_at"
      )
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

    const requestIds = rawRequests.map((request) => request.id);
    if (requestIds.length > 0) {
      const { data: contacts, error: contactsError } = await admin
        .from("student_private_contacts")
        .select("request_id, full_name, phone, email")
        .in("request_id", requestIds);
      if (contactsError) {
        throw new Error(`Supabase student contacts query failed: ${contactsError.message}`);
      }

      for (const contact of contacts ?? []) {
        contactMap.set(contact.request_id, {
          full_name: contact.full_name,
          phone: contact.phone,
          email: contact.email,
        });
      }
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
      return toPublicStudentRequest(req, contact, isUnlocked);
    });
}

export async function listStudentRequestPage(
  filters: {
    subject?: string;
    mode?: string;
    location?: string;
    minBudget?: number;
    maxBudget?: number;
    budgetFrequency?: "Per Hour" | "Per Month" | "Fixed Project";
    nonHourlyBudget?: boolean;
    query?: string;
    skillNames?: string[];
  } = {},
  viewerUserId?: string | null,
  page = 1,
  pageSize = 12
): Promise<StudentRequestPage> {
  const safePage = Math.max(1, Math.floor(page));
  const safePageSize = Math.min(50, Math.max(1, Math.floor(pageSize)));
  if (!isSupabaseServerConfigured()) {
    const all = (await listStudentRequests(filters, viewerUserId)).filter((request) => {
      if (filters.budgetFrequency && request.budget_frequency !== filters.budgetFrequency) return false;
      if (filters.nonHourlyBudget && request.budget_frequency === "Per Hour") return false;
      if (
        filters.skillNames?.length &&
        !request.subjects.some((subject) => filters.skillNames?.includes(subject))
      ) return false;
      return true;
    });
    const start = (safePage - 1) * safePageSize;
    return {
      requests: all.slice(start, start + safePageSize),
      total: all.length,
      page: safePage,
      page_size: safePageSize,
    };
  }

  const admin = createSupabaseAdminClient()!;
  let query = admin
    .from("student_requests")
    .select(
      "id, student_display_name, city, mode, subjects, headline, description, budget_amount, budget_frequency, unlock_cost, preferred_timings, level, status, created_at, student_private_contacts(full_name, phone, email)",
      { count: "exact" }
    )
    .eq("status", "open")
    .order("created_at", { ascending: false });
  if (filters.subject?.trim()) {
    query = query.contains("subjects", [filters.subject.trim()]);
  }
  if (filters.mode === "Online") {
    query = query.in("mode", ["Online", "Hybrid"]);
  } else if (filters.mode === "In-Person") {
    query = query.in("mode", ["In-Person", "Hybrid"]);
  }
  if (filters.location?.trim()) {
    query = query.ilike("city", `%${filters.location.trim().replace(/[%_,()]/g, "")}%`);
  }
  if (typeof filters.minBudget === "number" && filters.minBudget > 0) {
    query = query.gte("budget_amount", filters.minBudget);
  }
  if (typeof filters.maxBudget === "number" && filters.maxBudget > 0) {
    query = query.lte("budget_amount", filters.maxBudget);
  }
  if (filters.budgetFrequency === "Per Hour") {
    query = query.eq("budget_frequency", "Per Hour");
  } else if (filters.budgetFrequency) {
    query = query.neq("budget_frequency", "Per Hour");
  } else if (filters.nonHourlyBudget) {
    query = query.neq("budget_frequency", "Per Hour");
  }
  const skillNames = (filters.skillNames ?? [])
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 0 && skill.length <= 80);
  if (skillNames.length > 0) {
    query = query.overlaps("subjects", skillNames);
  }
  const search = filters.query?.trim().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ");
  if (search) {
    query = query.or(
      `headline.ilike.%${search}%,description.ilike.%${search}%,city.ilike.%${search}%,student_display_name.ilike.%${search}%`
    );
  }
  const start = (safePage - 1) * safePageSize;
  const { data: rows, count, error } = await query.range(start, start + safePageSize - 1);
  if (error) throw new Error(`Supabase paginated requirements query failed: ${error.message}`);

  const contacts = new Map<string, { full_name: string; phone: string; email: string }>();
  const requests: StudentRequestRow[] = (rows ?? []).map((row) => {
    const { student_private_contacts: rawContact, ...rest } = row as typeof row & {
      student_private_contacts?:
        | { full_name: string; phone: string; email: string }
        | { full_name: string; phone: string; email: string }[]
        | null;
    };
    const embedded = Array.isArray(rawContact) ? rawContact[0] : rawContact;
    if (embedded) {
      contacts.set(row.id, embedded);
    }
    return {
      ...rest,
      budget_amount: Number(rest.budget_amount),
      unlock_cost: Number(rest.unlock_cost),
    };
  });
  const ids = requests.map((request) => request.id);
  const { data: unlocksData, error: unlocksError } =
    viewerUserId && ids.length > 0
      ? await admin.from("unlocked_contacts").select("request_id").eq("tutor_id", viewerUserId).in("request_id", ids)
      : { data: [], error: null };
  if (unlocksError) throw new Error(`Supabase paginated unlock lookup failed: ${unlocksError.message}`);

  const unlocked = new Set((unlocksData ?? []).map((row) => row.request_id));
  return {
    requests: requests.map((request) =>
      toPublicStudentRequest(request, contacts.get(request.id), unlocked.has(request.id))
    ),
    total: count ?? 0,
    page: safePage,
    page_size: safePageSize,
  };
}

export async function getStudentRequestById(
  requestId: string,
  viewerUserId?: string | null
): Promise<StudentRequestPublic | null> {
  if (!isSupabaseServerConfigured()) {
    const all = await listStudentRequests({}, viewerUserId);
    return all.find((r) => r.id === requestId) ?? null;
  }

  const admin = createSupabaseAdminClient()!;
  const [{ data: row, error }, unlockResult] = await Promise.all([
    admin
      .from("student_requests")
      .select(
        "id, student_display_name, city, mode, subjects, headline, description, budget_amount, budget_frequency, unlock_cost, preferred_timings, level, status, created_at, student_private_contacts(full_name, phone, email)"
      )
      .eq("id", requestId)
      .eq("status", "open")
      .maybeSingle(),
    viewerUserId
      ? admin
          .from("unlocked_contacts")
          .select("request_id")
          .eq("tutor_id", viewerUserId)
          .eq("request_id", requestId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (error) throw new Error(`Supabase student request lookup failed: ${error.message}`);
  if (unlockResult.error) throw new Error(`Supabase unlock lookup failed: ${unlockResult.error.message}`);
  if (!row) return null;

  const { student_private_contacts: rawContact, ...rest } = row as typeof row & {
    student_private_contacts?:
      | { full_name: string; phone: string; email: string }
      | { full_name: string; phone: string; email: string }[]
      | null;
  };
  const contact = Array.isArray(rawContact) ? rawContact[0] : rawContact ?? undefined;
  return toPublicStudentRequest(
    {
      ...rest,
      budget_amount: Number(rest.budget_amount),
      unlock_cost: Number(rest.unlock_cost),
    },
    contact,
    Boolean(unlockResult.data)
  );
}

export async function createStudentRequirement(input: {
  learnerUserId?: string | null;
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
  contactPreferences: ContactPreference[];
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
    const { data: requestId, error: createError } = await admin.rpc(
      "create_learner_requirement",
      {
        p_learner_user_id: input.learnerUserId ?? null,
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
        p_contact_preferences: input.contactPreferences,
        p_skill_ids: input.skillIds ?? [],
      }
    );

    if (createError || typeof requestId !== "string") {
      if (createError && isMissingMarketplaceMigration(createError)) {
        throw new Error("Apply supabase/migrations/006_marketplace_workflows.sql before publishing learner requirements.");
      }
      throw new Error(
        `Supabase requirement creation failed: ${createError?.message ?? "No requirement ID returned"}`
      );
    }

    const { data: reqRow, error: reqErr } = await admin
      .from("student_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (reqErr || !reqRow) {
      throw new Error(reqErr?.message || "Created requirement could not be loaded");
    }

    return toPublicStudentRequest(reqRow, {
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
    }, false);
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
      learner_user_id: input.learnerUserId ?? null,
      contact_preferences: input.contactPreferences,
    };
    db.student_requests.unshift(newReq);
    db.student_private_contacts.push({
      request_id: id,
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
    });

    return toPublicStudentRequest(
      newReq,
      {
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
      },
      false
    );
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
      .select(
        "id, user_id, type, amount_credits, amount_inr, pack_name, description, razorpay_order_id, razorpay_payment_id, status, created_at"
      )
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

export async function getLearnerDashboardData(
  learnerUserId: string
): Promise<LearnerRequirementDashboardEntry[]> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: requestRows, error: requestsError } = await admin
      .from("student_requests")
      .select(
        "id, student_display_name, city, mode, subjects, headline, description, budget_amount, budget_frequency, unlock_cost, preferred_timings, level, status, contact_preferences, created_at"
      )
      .eq("learner_user_id", learnerUserId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (requestsError) {
      throw new Error(`Supabase learner requirements query failed: ${requestsError.message}`);
    }

    const requests = requestRows ?? [];
    if (requests.length === 0) return [];
    const requestIds = requests.map((request) => request.id);

    const [
      { data: contactRows, error: contactsError },
      { data: responseRows, error: responsesError },
    ] = await Promise.all([
      admin
        .from("student_private_contacts")
        .select("request_id, full_name, phone, email")
        .in("request_id", requestIds),
      admin
        .from("requirement_responses")
        .select("id, requirement_id, instructor_profile_id, message, status, created_at, updated_at")
        .in("requirement_id", requestIds)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (contactsError) {
      throw new Error(`Supabase learner contact history query failed: ${contactsError.message}`);
    }
    if (responsesError) {
      throw new Error(`Supabase learner responses query failed: ${responsesError.message}`);
    }

    const responseList = responseRows ?? [];
    const instructorIds = Array.from(
      new Set(responseList.map((response) => response.instructor_profile_id))
    );
    const instructorRows =
      instructorIds.length > 0
        ? await admin
            .from("tutor_profiles")
            .select("id, full_name, slug, avatar_url")
            .in("id", instructorIds)
        : { data: [], error: null };
    if (instructorRows.error) {
      throw new Error(`Supabase learner response profiles query failed: ${instructorRows.error.message}`);
    }

    const contactsByRequest = new Map(
      (contactRows ?? []).map((contact) => [contact.request_id, contact])
    );
    const instructorsById = new Map(
      (instructorRows.data ?? []).map((instructor) => [instructor.id, instructor])
    );
    const responsesByRequest = new Map<string, RequirementResponseSummary[]>();

    for (const response of responseList) {
      const instructor = instructorsById.get(response.instructor_profile_id);
      if (!instructor) continue;
      const current = responsesByRequest.get(response.requirement_id) ?? [];
      current.push({
        ...response,
        instructor_name: instructor.full_name,
        instructor_slug: instructor.slug,
        instructor_avatar_url: instructor.avatar_url,
      });
      responsesByRequest.set(response.requirement_id, current);
    }

    return requests.map((request) => {
      const contact = contactsByRequest.get(request.id);
      return {
        request: toPublicStudentRequest(request, contact, false),
        contact_preferences: request.contact_preferences ?? ["phone", "email"],
        private_contact: contact ?? null,
        responses: responsesByRequest.get(request.id) ?? [],
      };
    });
  }

  const db = await readLocalDb();
  const requests = db.student_requests
    .filter((request) => request.learner_user_id === learnerUserId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 100);
  const contactsByRequest = new Map(
    db.student_private_contacts.map((contact) => [contact.request_id, contact])
  );
  const instructorsById = new Map(db.tutor_profiles.map((profile) => [profile.id, profile]));

  return requests.map((request) => {
    const contact = contactsByRequest.get(request.id);
    const responses = db.requirement_responses
      .filter((response) => response.requirement_id === request.id)
      .flatMap((response) => {
        const instructor = instructorsById.get(response.instructor_profile_id);
        if (!instructor) return [];
        return [{
          ...response,
          instructor_name: instructor.full_name,
          instructor_slug: instructor.slug,
          instructor_avatar_url: instructor.avatar_url,
        }];
      });
    return {
      request: toPublicStudentRequest(request, contact, false),
      contact_preferences: request.contact_preferences ?? ["phone", "email"],
      private_contact: contact ?? null,
      responses,
    };
  });
}

export async function createRequirementResponse(
  instructorUserId: string,
  requirementId: string,
  message: string
): Promise<string> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin.rpc("respond_to_learning_requirement", {
      p_user_id: instructorUserId,
      p_requirement_id: requirementId,
      p_message: message.trim(),
    });
    if (error || typeof data !== "string") {
      if (error && isMissingMarketplaceMigration(error)) {
        throw new Error("Apply supabase/migrations/006_marketplace_workflows.sql before instructors respond to learner requirements.");
      }
      throw new Error(`Supabase instructor response failed: ${error?.message ?? "No response ID returned"}`);
    }
    return data;
  }

  return withLocalDbWrite((db) => {
    const profile = db.tutor_profiles.find((item) => item.user_id === instructorUserId);
    const request = db.student_requests.find(
      (item) => item.id === requirementId && item.status === "open"
    );
    if (!profile || !request) throw new Error("Open requirement or instructor profile not found");
    if (request.learner_user_id === instructorUserId) {
      throw new Error("You cannot respond to your own requirement");
    }
    const existing = db.requirement_responses.find(
      (response) =>
        response.requirement_id === requirementId &&
        response.instructor_profile_id === profile.id
    );
    if (!message.trim() || message.trim().length > 2000) {
      throw new Error("Response message must be between 1 and 2000 characters");
    }
    const now = new Date().toISOString();
    if (existing) {
      if (existing.status === "accepted") {
        throw new Error("This response has already been accepted");
      }
      existing.message = message.trim();
      existing.status = "pending";
      existing.updated_at = now;
      return existing.id;
    }

    const response = {
      id: crypto.randomUUID(),
      requirement_id: requirementId,
      instructor_profile_id: profile.id,
      message: message.trim(),
      status: "pending" as const,
      created_at: now,
      updated_at: now,
    };
    db.requirement_responses.push(response);
    if (request.learner_user_id) {
      db.notifications.unshift({
        id: crypto.randomUUID(),
        user_id: request.learner_user_id,
        notification_type: "instructor_response",
        title: "A new instructor responded",
        body: "An instructor responded to your learning requirement.",
        payload: { requirement_id: requirementId, response_id: response.id },
        read_at: null,
        created_at: now,
      });
    }
    return response.id;
  });
}

export async function updateLearnerResponse(
  learnerUserId: string,
  responseId: string,
  decision: "accepted" | "declined"
): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin.rpc("update_learning_response", {
      p_learner_user_id: learnerUserId,
      p_response_id: responseId,
      p_decision: decision,
    });
    if (error && isMissingMarketplaceMigration(error)) {
      throw new Error("Apply supabase/migrations/006_marketplace_workflows.sql before managing learner responses.");
    }
    if (error) throw new Error(`Supabase learner response update failed: ${error.message}`);
    return;
  }

  await withLocalDbWrite((db) => {
    const response = db.requirement_responses.find((item) => item.id === responseId);
    const request = response
      ? db.student_requests.find(
          (item) => item.id === response.requirement_id && item.learner_user_id === learnerUserId
        )
      : undefined;
    if (!response || !request || response.status !== "pending") {
      throw new Error("Pending response not found for this learner");
    }
    response.status = decision;
    response.updated_at = new Date().toISOString();
    if (decision === "accepted") {
      for (const otherResponse of db.requirement_responses) {
        if (
          otherResponse.requirement_id === response.requirement_id &&
          otherResponse.id !== response.id &&
          otherResponse.status === "pending"
        ) {
          otherResponse.status = "declined";
          otherResponse.updated_at = response.updated_at;
        }
      }
    }
    const instructor = db.tutor_profiles.find(
      (profile) => profile.id === response.instructor_profile_id
    );
    if (instructor) {
      db.notifications.unshift({
        id: crypto.randomUUID(),
        user_id: instructor.user_id,
        notification_type: "learner_response_decision",
        title: decision === "accepted" ? "Your response was accepted" : "Your response was declined",
        body: decision === "accepted"
          ? "The learner accepted your response."
          : "The learner declined your response.",
        payload: { requirement_id: response.requirement_id, response_id: response.id },
        read_at: null,
        created_at: response.updated_at,
      });
    }
  });
}

export async function listNotifications(
  userId: string
): Promise<MarketplaceNotification[]> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin
      .from("notifications")
      .select("id, notification_type, title, body, payload, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(`Supabase notifications query failed: ${error.message}`);
    return data ?? [];
  }
  const db = await readLocalDb();
  return db.notifications
    .filter((notification) => notification.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 50)
    .map((notification) => ({
      id: notification.id,
      notification_type: notification.notification_type,
      title: notification.title,
      body: notification.body,
      payload: notification.payload,
      read_at: notification.read_at,
      created_at: notification.created_at,
    }));
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const readAt = new Date().toISOString();
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin
      .from("notifications")
      .update({ read_at: readAt })
      .eq("id", notificationId)
      .eq("user_id", userId);
    if (error) throw new Error(`Supabase notification update failed: ${error.message}`);
    return;
  }
  await withLocalDbWrite((db) => {
    const notification = db.notifications.find(
      (item) => item.id === notificationId && item.user_id === userId
    );
    if (notification) notification.read_at = readAt;
  });
}

export async function getInstructorDashboardData(
  userId: string
): Promise<InstructorDashboardData> {
  const [profile, currentUser, transactions, notifications] = await Promise.all([
    getTutorByUserId(userId),
    getActiveUser(),
    listCreditTransactions(userId),
    listNotifications(userId),
  ]);
  if (!profile) {
    return {
      profile: null,
      credits_balance: currentUser?.id === userId ? currentUser.credits_balance : 0,
      responses: [],
      leads: [],
      inquiries: [],
      transactions,
      profile_views: 0,
      saved_count: 0,
      notifications,
    };
  }

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const [
      { data: responseRows, error: responsesError },
      { data: unlockRows, error: unlocksError },
      { data: inquiries, error: inquiriesError },
      { count: profileViews, error: viewsError },
      { count: savedCount, error: savedError },
    ] = await Promise.all([
      admin
        .from("requirement_responses")
        .select("id, requirement_id, instructor_profile_id, message, status, created_at, updated_at")
        .eq("instructor_profile_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("unlocked_contacts")
        .select("request_id, credits_spent, created_at")
        .eq("tutor_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("tutor_inquiries")
        .select("id, tutor_id, student_name, student_email, student_phone, preferred_mode, message, created_at")
        .eq("tutor_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("instructor_profile_views")
        .select("id", { count: "exact", head: true })
        .eq("instructor_profile_id", profile.id),
      admin
        .from("saved_instructors")
        .select("learner_user_id", { count: "exact", head: true })
        .eq("instructor_profile_id", profile.id),
    ]);
    if (responsesError) throw new Error(`Supabase instructor responses query failed: ${responsesError.message}`);
    if (unlocksError) throw new Error(`Supabase instructor lead history query failed: ${unlocksError.message}`);
    if (inquiriesError) throw new Error(`Supabase instructor inquiries query failed: ${inquiriesError.message}`);
    if (viewsError) throw new Error(`Supabase instructor profile analytics query failed: ${viewsError.message}`);
    if (savedError) throw new Error(`Supabase saved learner count query failed: ${savedError.message}`);

    const responseSummaries: RequirementResponseSummary[] = (responseRows ?? []).map((response) => ({
      ...response,
      instructor_name: profile.full_name,
      instructor_slug: profile.slug,
      instructor_avatar_url: profile.avatar_url,
    }));
    const leadRows = unlockRows ?? [];
    const requirementIds = Array.from(new Set(leadRows.map((lead) => lead.request_id)));
    const [{ data: requirements, error: requirementsError }, { data: contacts, error: contactsError }] =
      requirementIds.length > 0
        ? await Promise.all([
            admin
              .from("student_requests")
              .select("id, headline, city, mode, budget_amount, budget_frequency")
              .in("id", requirementIds),
            admin
              .from("student_private_contacts")
              .select("request_id, full_name, phone, email")
              .in("request_id", requirementIds),
          ])
        : [{ data: [], error: null }, { data: [], error: null }];
    if (requirementsError) throw new Error(`Supabase unlocked requirement details query failed: ${requirementsError.message}`);
    if (contactsError) throw new Error(`Supabase unlocked contact history query failed: ${contactsError.message}`);

    const requirementById = new Map((requirements ?? []).map((request) => [request.id, request]));
    const contactByRequest = new Map((contacts ?? []).map((contact) => [contact.request_id, contact]));
    const leads: InstructorLeadHistory[] = leadRows.flatMap((lead) => {
      const request = requirementById.get(lead.request_id);
      if (!request) return [];
      return [{
        request_id: request.id,
        headline: request.headline,
        city: request.city,
        mode: request.mode,
        budget_amount: Number(request.budget_amount),
        budget_frequency: request.budget_frequency,
        credits_spent: Number(lead.credits_spent),
        unlocked_at: lead.created_at,
        contact: contactByRequest.get(request.id) ?? null,
      }];
    });

    return {
      profile,
      credits_balance: currentUser?.id === userId ? currentUser.credits_balance : 0,
      responses: responseSummaries,
      leads,
      inquiries: inquiries ?? [],
      transactions,
      profile_views: profileViews ?? 0,
      saved_count: savedCount ?? 0,
      notifications,
    };
  }

  const db = await readLocalDb();
  const responses: RequirementResponseSummary[] = db.requirement_responses
    .filter((response) => response.instructor_profile_id === profile.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((response) => ({
      ...response,
      instructor_name: profile.full_name,
      instructor_slug: profile.slug,
      instructor_avatar_url: profile.avatar_url,
    }));
  const requirementById = new Map(db.student_requests.map((request) => [request.id, request]));
  const contactByRequest = new Map(db.student_private_contacts.map((contact) => [contact.request_id, contact]));
  const leads: InstructorLeadHistory[] = db.unlocked_contacts
    .filter((lead) => lead.tutor_id === userId)
    .flatMap((lead) => {
      const request = requirementById.get(lead.request_id);
      if (!request) return [];
      return [{
        request_id: request.id,
        headline: request.headline,
        city: request.city,
        mode: request.mode,
        budget_amount: request.budget_amount,
        budget_frequency: request.budget_frequency,
        credits_spent: lead.credits_spent,
        unlocked_at: lead.created_at,
        contact: contactByRequest.get(request.id) ?? null,
      }];
    });
  return {
    profile,
    credits_balance: currentUser?.id === userId ? currentUser.credits_balance : 0,
    responses,
    leads,
    inquiries: db.tutor_inquiries
      .filter((inquiry) => inquiry.tutor_id === profile.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 50),
    transactions,
    profile_views: db.profile_views.filter((view) => view.instructor_profile_id === profile.id).length,
    saved_count: db.saved_instructors.filter((saved) => saved.instructor_profile_id === profile.id).length,
    notifications,
  };
}

export async function recordInstructorProfileView(
  instructorProfileId: string,
  viewerUserId: string | null
): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin.from("instructor_profile_views").insert({
      instructor_profile_id: instructorProfileId,
      viewer_user_id: viewerUserId,
    });
    if (error) throw new Error(`Supabase instructor profile view insert failed: ${error.message}`);
    return;
  }
  await withLocalDbWrite((db) => {
    db.profile_views.push({
      instructor_profile_id: instructorProfileId,
      viewed_at: new Date().toISOString(),
    });
  });
}

export async function listSavedInstructors(
  learnerUserId: string
): Promise<SavedInstructorSummary[]> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: savedRows, error: savedError } = await admin
      .from("saved_instructors")
      .select("instructor_profile_id")
      .eq("learner_user_id", learnerUserId)
      .order("created_at", { ascending: false });
    if (savedError) throw new Error(`Supabase saved instructors query failed: ${savedError.message}`);
    const ids = (savedRows ?? []).map((row) => row.instructor_profile_id);
    if (ids.length === 0) return [];
    const { data, error } = await admin
      .from("tutor_profiles")
      .select("id, slug, full_name, headline, city, avatar_url, subjects, hourly_fee, pricing_unit, session_duration_minutes")
      .in("id", ids);
    if (error) throw new Error(`Supabase saved instructor profiles query failed: ${error.message}`);
    const profiles = new Map((data ?? []).map((profile) => [profile.id, profile]));
    return ids
      .map((id) => profiles.get(id))
      .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile))
      .map((profile) => ({ ...profile, hourly_fee: Number(profile.hourly_fee) }));
  }

  const db = await readLocalDb();
  const profileById = new Map(db.tutor_profiles.map((profile) => [profile.id, profile]));
  return db.saved_instructors
    .filter((saved) => saved.learner_user_id === learnerUserId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((saved) => profileById.get(saved.instructor_profile_id))
    .filter((profile): profile is TutorProfile => Boolean(profile))
    .map(({ id, slug, full_name, headline, city, avatar_url, subjects, hourly_fee, pricing_unit, session_duration_minutes }) => ({
      id,
      slug,
      full_name,
      headline,
      city,
      avatar_url,
      subjects,
      hourly_fee,
      pricing_unit,
      session_duration_minutes,
    }));
}

export async function saveInstructor(
  learnerUserId: string,
  instructorProfileId: string
): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin.from("saved_instructors").upsert(
      { learner_user_id: learnerUserId, instructor_profile_id: instructorProfileId },
      { onConflict: "learner_user_id,instructor_profile_id", ignoreDuplicates: true }
    );
    if (error) throw new Error(`Supabase save instructor failed: ${error.message}`);
    return;
  }

  await withLocalDbWrite((db) => {
    if (!db.tutor_profiles.some((profile) => profile.id === instructorProfileId)) {
      throw new Error("Instructor profile not found");
    }
    if (!db.saved_instructors.some(
      (saved) =>
        saved.learner_user_id === learnerUserId &&
        saved.instructor_profile_id === instructorProfileId
    )) {
      db.saved_instructors.push({
        learner_user_id: learnerUserId,
        instructor_profile_id: instructorProfileId,
        created_at: new Date().toISOString(),
      });
    }
  });
}

export async function removeSavedInstructor(
  learnerUserId: string,
  instructorProfileId: string
): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin
      .from("saved_instructors")
      .delete()
      .eq("learner_user_id", learnerUserId)
      .eq("instructor_profile_id", instructorProfileId);
    if (error) throw new Error(`Supabase remove saved instructor failed: ${error.message}`);
    return;
  }
  await withLocalDbWrite((db) => {
    db.saved_instructors = db.saved_instructors.filter(
      (saved) =>
        saved.learner_user_id !== learnerUserId ||
        saved.instructor_profile_id !== instructorProfileId
    );
  });
}

export async function closeLearnerRequirement(
  learnerUserId: string,
  requirementId: string
): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data, error } = await admin
      .from("student_requests")
      .update({ status: "closed" })
      .eq("id", requirementId)
      .eq("learner_user_id", learnerUserId)
      .eq("status", "open")
      .select("id")
      .maybeSingle();
    if (error) throw new Error(`Supabase close requirement failed: ${error.message}`);
    if (!data) throw new Error("Open requirement not found for this learner");
    return;
  }
  await withLocalDbWrite((db) => {
    const request = db.student_requests.find(
      (item) =>
        item.id === requirementId &&
        item.learner_user_id === learnerUserId &&
        item.status === "open"
    );
    if (!request) throw new Error("Open requirement not found for this learner");
    request.status = "closed";
  });
}

export async function createTutorReview(input: {
  learnerUserId: string;
  learnerName: string;
  requirementId: string;
  rating: number;
  comment: string;
}): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: request, error: requestError } = await admin
      .from("student_requests")
      .select("id, learner_user_id, headline")
      .eq("id", input.requirementId)
      .eq("learner_user_id", input.learnerUserId)
      .maybeSingle();
    if (requestError) throw new Error(`Supabase review requirement lookup failed: ${requestError.message}`);
    if (!request) throw new Error("Only the owner of a requirement can review an instructor");

    const { data: response, error: responseError } = await admin
      .from("requirement_responses")
      .select("instructor_profile_id")
      .eq("requirement_id", input.requirementId)
      .eq("status", "accepted")
      .maybeSingle();
    if (responseError) throw new Error(`Supabase accepted instructor lookup failed: ${responseError.message}`);
    if (!response) throw new Error("Accept an instructor response before submitting a review");

    const { error } = await admin.from("tutor_reviews").insert({
      tutor_id: response.instructor_profile_id,
      reviewer_user_id: input.learnerUserId,
      reviewer_name: input.learnerName,
      reviewer_context: request.headline,
      requirement_id: input.requirementId,
      rating: input.rating,
      comment: input.comment.trim(),
      moderation_status: "pending",
    });
    if (error) throw new Error(`Supabase review submission failed: ${error.message}`);
    return;
  }

  await withLocalDbWrite((db) => {
    const request = db.student_requests.find(
      (item) =>
        item.id === input.requirementId &&
        item.learner_user_id === input.learnerUserId
    );
    const response = db.requirement_responses.find(
      (item) =>
        item.requirement_id === input.requirementId &&
        item.status === "accepted"
    );
    if (!request || !response) {
      throw new Error("Only the owner of a requirement can review an accepted instructor");
    }
    if (db.tutor_reviews.some(
      (review) =>
        review.reviewer_user_id === input.learnerUserId &&
        review.requirement_id === input.requirementId
    )) {
      throw new Error("A review has already been submitted for this requirement");
    }
    db.tutor_reviews.push({
      id: crypto.randomUUID(),
      tutor_id: response.instructor_profile_id,
      reviewer_user_id: input.learnerUserId,
      requirement_id: input.requirementId,
      moderation_status: "pending",
      reviewer_name: input.learnerName,
      reviewer_context: request.headline,
      rating: input.rating,
      comment: input.comment.trim(),
      created_at: new Date().toISOString(),
    });
  });
}

export async function reportLead(input: {
  reporterUserId: string;
  requirementId: string;
  reason: "closed" | "inaccurate" | "duplicate" | "spam" | "other";
  details: string;
}): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { error } = await admin.from("lead_reports").insert({
      reporter_user_id: input.reporterUserId,
      requirement_id: input.requirementId,
      reason: input.reason,
      details: input.details.trim() || null,
    });
    if (error) throw new Error(`Supabase lead report failed: ${error.message}`);
    return;
  }
  await withLocalDbWrite((db) => {
    if (!db.student_requests.some((request) => request.id === input.requirementId)) {
      throw new Error("Requirement not found");
    }
    db.lead_reports.push({
      id: crypto.randomUUID(),
      reporter_user_id: input.reporterUserId,
      requirement_id: input.requirementId,
      reason: input.reason,
      details: input.details.trim() || null,
      status: "pending",
      created_at: new Date().toISOString(),
    });
  });
}

const PUBLIC_TUTOR_SELECT =
  "id, slug, full_name, headline, bio, education, subjects, hourly_fee, teaching_mode, city, availability, years_experience, rating, reviews_count, verified, avatar_url, languages, state, service_areas, category_details, pricing_unit, session_duration_minutes, created_at, updated_at";

async function enrichPublicTutors(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  profiles: (PublicTutorProfile | TutorProfile)[],
  options: { sort?: boolean } = {}
): Promise<PublicTutorProfile[]> {
  if (profiles.length === 0) return [];
  const profileIds = profiles.map((profile) => profile.id);
  const [{ data: reviewRows, error: reviewError }, { data: verificationRows, error: verificationError }] =
    await Promise.all([
      admin
        .from("tutor_reviews")
        .select("tutor_id, rating")
        .eq("moderation_status", "approved")
        .in("tutor_id", profileIds),
      admin
        .from("instructor_verifications")
        .select("instructor_profile_id, verification_type, status")
        .eq("status", "verified")
        .in("instructor_profile_id", profileIds),
    ]);
  if (reviewError) throw new Error(`Supabase instructor reviews query failed: ${reviewError.message}`);
  if (verificationError) throw new Error(`Supabase instructor verifications query failed: ${verificationError.message}`);

  const reviewTotals = new Map<string, { count: number; total: number }>();
  for (const review of reviewRows ?? []) {
    const current = reviewTotals.get(review.tutor_id) ?? { count: 0, total: 0 };
    current.count += 1;
    current.total += review.rating;
    reviewTotals.set(review.tutor_id, current);
  }
  const verifications = new Map<string, NonNullable<TutorProfile["verification_statuses"]>>();
  for (const verification of verificationRows ?? []) {
    const current = verifications.get(verification.instructor_profile_id) ?? [];
    current.push({
      verification_type: verification.verification_type,
      status: verification.status,
    });
    verifications.set(verification.instructor_profile_id, current);
  }

  const enriched = profiles.map((profile) => {
    const totals = reviewTotals.get(profile.id);
    return toPublicTutorProfile({
      ...profile,
      rating: totals ? totals.total / totals.count : 0,
      reviews_count: totals?.count ?? 0,
      verification_statuses: verifications.get(profile.id) ?? [],
    });
  });

  if (options.sort !== false) {
    enriched.sort(
      (a, b) =>
        (b.verification_statuses?.length ?? 0) - (a.verification_statuses?.length ?? 0) ||
        b.rating - a.rating
    );
  }
  return enriched;
}

export async function listTutors(
  filters: {
    subject?: string;
    subjectNames?: string[];
    mode?: string;
    city?: string;
    cityNames?: string[];
    minFee?: number;
    maxFee?: number;
    query?: string;
  } = {}
): Promise<PublicTutorProfile[]> {
  let tutors: PublicTutorProfile[] = [];

  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: joinedRows, error: joinedError } = await admin
      .from("tutor_profiles")
      .select(`${PUBLIC_TUTOR_SELECT}, profiles!tutor_profiles_user_id_fkey!inner(account_status)`)
      .eq("profiles.account_status", "active")
      .order("created_at", { ascending: false });

    if (joinedError && isMissingMarketplaceMigration(joinedError)) {
      const { data: legacyRows, error: legacyError } = await admin
        .from("tutor_profiles")
        .select(PUBLIC_TUTOR_SELECT)
        .order("created_at", { ascending: false });
      if (legacyError) {
        throw new Error(`Supabase tutor profiles query failed: ${legacyError.message}`);
      }
      const normalized = (legacyRows ?? []).map((t) => ({
        ...t,
        hourly_fee: Number(t.hourly_fee),
        rating: Number(t.rating),
      }));
      tutors = await enrichPublicTutors(admin, normalized);
    } else if (joinedError) {
      throw new Error(`Supabase tutor profiles query failed: ${joinedError.message}`);
    } else {
      const normalized = (joinedRows ?? []).map((row) => {
        const { profiles: accountProfile, ...tutor } = row;
        void accountProfile;
        return {
          ...tutor,
          hourly_fee: Number(tutor.hourly_fee),
          rating: Number(tutor.rating),
        };
      });
      tutors = await enrichPublicTutors(admin, normalized);
    }
  } else {
    const db = await readLocalDb();
    tutors = db.tutor_profiles
      .map((tutor) =>
        toPublicTutorProfile({
          ...tutor,
          rating: 0,
          reviews_count: 0,
          verified: false,
          verification_statuses: [],
        })
      )
      .sort(
        (a, b) =>
          (b.verification_statuses?.length ?? 0) - (a.verification_statuses?.length ?? 0) ||
          b.rating - a.rating
      );
  }

  const q = filters.query?.trim().toLowerCase() ?? "";
  const subj = filters.subject?.trim().toLowerCase() ?? "";
  const subjectNames = new Set((filters.subjectNames ?? []).map(normalizeSubjectName));
  const mode = filters.mode?.trim().toLowerCase() ?? "";
  const city = filters.city?.trim().toLowerCase() ?? "";
  const cityNames = new Set((filters.cityNames ?? []).map(normalizeCityName));

  return tutors.filter((t) => {
    if (subjectNames.size > 0) {
      if (!t.subjects.some((subject) => subjectNames.has(normalizeSubjectName(subject)))) return false;
    }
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
    if (cityNames.size > 0 && !cityNames.has(normalizeCityName(t.city))) return false;
    if (typeof filters.maxFee === "number" && filters.maxFee > 0) {
      if (t.hourly_fee > filters.maxFee) return false;
    }
    if (typeof filters.minFee === "number" && filters.minFee > 0) {
      if (t.hourly_fee < filters.minFee) return false;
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

export async function listTutorsForSubject(
  subjectNames: string[],
  skillId?: string
): Promise<PublicTutorProfile[]> {
  const subjectNamesSet = new Set(
    subjectNames.map(normalizeSubjectName).filter(Boolean)
  );
  if (subjectNamesSet.size === 0) return [];

  const skillProfileIdsPromise: Promise<Set<string>> =
    isSupabaseServerConfigured() && skillId
      ? (async () => {
          const admin = createSupabaseAdminClient();
          if (!admin) {
            throw new Error("Supabase admin client is unavailable for instructor skill lookup.");
          }
          const { data, error } = await admin
            .from("instructor_skills")
            .select("instructor_profile_id")
            .eq("skill_id", skillId);
          if (error) {
            throw new Error(`Supabase instructor skill lookup failed: ${error.message}`);
          }
          return new Set((data ?? []).map((row) => row.instructor_profile_id));
        })()
      : Promise.resolve(new Set<string>());

  const [tutors, skillProfileIds] = await Promise.all([
    listTutors(),
    skillProfileIdsPromise,
  ]);
  return tutors.filter(
    (tutor) =>
      skillProfileIds.has(tutor.id) ||
      tutor.subjects.some((subject) => subjectNamesSet.has(normalizeSubjectName(subject)))
  );
}

export async function listTutorPage(
  filters: {
    subject?: string;
    subjectNames?: string[];
    mode?: string;
    city?: string;
    cityNames?: string[];
    minFee?: number;
    maxFee?: number;
    query?: string;
  } = {},
  page = 1,
  pageSize = 12
): Promise<PublicTutorPage> {
  const safePage = Math.max(1, Math.floor(page));
  const safePageSize = Math.min(50, Math.max(1, Math.floor(pageSize)));
  const start = (safePage - 1) * safePageSize;
  if (!isSupabaseServerConfigured()) {
    const tutors = await listTutors(filters);
    return {
      tutors: tutors.slice(start, start + safePageSize),
      total: tutors.length,
      page: safePage,
      page_size: safePageSize,
    };
  }

  const admin = createSupabaseAdminClient()!;
  let query = admin
    .from("tutor_profiles")
    .select(
      `${PUBLIC_TUTOR_SELECT}, profiles!tutor_profiles_user_id_fkey!inner(account_status)`,
      { count: "exact" }
    )
    .eq("profiles.account_status", "active")
    .order("created_at", { ascending: false });
  if (filters.subject?.trim()) query = query.contains("subjects", [filters.subject.trim()]);
  if (filters.subjectNames?.length) query = query.overlaps("subjects", filters.subjectNames);
  if (filters.mode === "Online") query = query.in("teaching_mode", ["Online", "Both"]);
  if (filters.mode === "In-Person") query = query.in("teaching_mode", ["In-Person", "Both"]);
  if (filters.cityNames?.length) query = query.in("city", filters.cityNames);
  else if (filters.city?.trim()) {
    const city = filters.city.trim().replace(/[%_,()]/g, "");
    query = query.ilike("city", `%${city}%`);
  }
  if (typeof filters.minFee === "number" && filters.minFee > 0) {
    query = query.gte("hourly_fee", filters.minFee);
  }
  if (typeof filters.maxFee === "number" && filters.maxFee > 0) {
    query = query.lte("hourly_fee", filters.maxFee);
  }
  const search = filters.query?.trim().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ");
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,headline.ilike.%${search}%,bio.ilike.%${search}%,education.ilike.%${search}%,city.ilike.%${search}%,subjects.ov.{"${search}"}`
    );
  }
  const { data: rows, count, error } = await query.range(start, start + safePageSize - 1);
  if (error && isMissingMarketplaceMigration(error)) {
    const tutors = await listTutors(filters);
    return {
      tutors: tutors.slice(start, start + safePageSize),
      total: tutors.length,
      page: safePage,
      page_size: safePageSize,
    };
  }
  if (error) throw new Error(`Supabase paginated instructor query failed: ${error.message}`);

  const profiles = (rows ?? []).map((row) => {
    const { profiles: accountProfile, ...tutor } = row;
    void accountProfile;
    return {
      ...tutor,
      hourly_fee: Number(tutor.hourly_fee),
      rating: Number(tutor.rating),
    };
  });
  const tutors = await enrichPublicTutors(admin, profiles);
  return {
    tutors,
    total: count ?? 0,
    page: safePage,
    page_size: safePageSize,
  };
}

export async function listFeaturedTutors(): Promise<PublicTutorProfile[]> {
  if (!isSupabaseServerConfigured()) {
    return (await listTutorPage({}, 1, 6)).tutors;
  }

  const admin = createSupabaseAdminClient()!;
  const now = new Date().toISOString();
  const { data: featuredRows, error } = await admin
    .from("featured_instructors")
    .select("instructor_profile_id, display_order")
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("display_order")
    .limit(6);
  if (error && !isMissingMarketplaceMigration(error)) {
    throw new Error(`Supabase featured instructors query failed: ${error.message}`);
  }
  if (error || !featuredRows?.length) {
    return (await listTutorPage({}, 1, 6)).tutors;
  }

  const featuredIds = featuredRows.map((row) => row.instructor_profile_id);
  const { data: profileRows, error: profilesError } = await admin
    .from("tutor_profiles")
    .select(`${PUBLIC_TUTOR_SELECT}, profiles!tutor_profiles_user_id_fkey!inner(account_status)`)
    .eq("profiles.account_status", "active")
    .in("id", featuredIds);
  if (profilesError) {
    throw new Error(`Supabase featured tutor profiles query failed: ${profilesError.message}`);
  }

  const normalized = (profileRows ?? []).map((row) => {
    const { profiles: accountProfile, ...tutor } = row;
    void accountProfile;
    return {
      ...tutor,
      hourly_fee: Number(tutor.hourly_fee),
      rating: Number(tutor.rating),
    };
  });
  const enriched = await enrichPublicTutors(admin, normalized, { sort: false });
  const tutorById = new Map(enriched.map((tutor) => [tutor.id, tutor]));
  const orderedFeatured = featuredRows
    .map((row) => tutorById.get(row.instructor_profile_id))
    .filter((tutor): tutor is PublicTutorProfile => Boolean(tutor));
  return orderedFeatured.length > 0 ? orderedFeatured : (await listTutorPage({}, 1, 6)).tutors;
}

export async function getTutorBySlug(slug: string): Promise<PublicTutorProfile | null> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    let tutorRow: (PublicTutorProfile & { hourly_fee: number | string }) | null = null;
    const { data: joinedTutor, error: joinedError } = await admin
      .from("tutor_profiles")
      .select(`${PUBLIC_TUTOR_SELECT}, profiles!tutor_profiles_user_id_fkey!inner(account_status)`)
      .eq("slug", slug)
      .eq("profiles.account_status", "active")
      .maybeSingle();

    if (joinedError && isMissingMarketplaceMigration(joinedError)) {
      const { data: legacyTutor, error: legacyError } = await admin
        .from("tutor_profiles")
        .select(PUBLIC_TUTOR_SELECT)
        .eq("slug", slug)
        .maybeSingle();
      if (legacyError) {
        throw new Error(`Supabase tutor lookup failed: ${legacyError.message}`);
      }
      tutorRow = legacyTutor;
    } else if (joinedError) {
      throw new Error(`Supabase tutor lookup failed: ${joinedError.message}`);
    } else if (joinedTutor) {
      const { profiles: accountProfile, ...rest } = joinedTutor;
      void accountProfile;
      tutorRow = rest;
    }

    if (!tutorRow) return null;

    const [
      { data: reviews, error: reviewsError },
      { data: verificationRows, error: verificationError },
      { data: portfolioRows, error: portfolioError },
    ] = await Promise.all([
      admin
        .from("tutor_reviews")
        .select("id, tutor_id, reviewer_name, reviewer_context, rating, comment, created_at")
        .eq("tutor_id", tutorRow.id)
        .eq("moderation_status", "approved")
        .order("created_at", { ascending: false }),
      admin
        .from("instructor_verifications")
        .select("verification_type, status")
        .eq("instructor_profile_id", tutorRow.id),
      admin
        .from("instructor_portfolio_items")
        .select("id, media_type, external_url, caption")
        .eq("instructor_profile_id", tutorRow.id)
        .order("display_order"),
    ]);
    if (reviewsError) {
      throw new Error(`Supabase tutor reviews query failed: ${reviewsError.message}`);
    }
    if (verificationError) {
      throw new Error(`Supabase instructor verifications query failed: ${verificationError.message}`);
    }
    if (portfolioError) {
      throw new Error(`Supabase instructor portfolio query failed: ${portfolioError.message}`);
    }

    return toPublicTutorProfile({
      ...tutorRow,
      hourly_fee: Number(tutorRow.hourly_fee),
      rating:
        reviews && reviews.length > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
          : 0,
      reviews_count: reviews?.length ?? 0,
      reviews: reviews ?? [],
      verification_statuses: verificationRows ?? [],
      portfolio_items: portfolioRows ?? [],
    });
  }

  const db = await readLocalDb();
  const tutor = db.tutor_profiles.find((t) => t.slug === slug);
  if (!tutor) return null;
  return toPublicTutorProfile({
    ...tutor,
    rating: 0,
    reviews_count: 0,
    verified: false,
    verification_statuses: [],
    reviews: [],
  });
}

export async function getTutorByUserId(userId: string): Promise<TutorProfile | null> {
  if (isSupabaseServerConfigured()) {
    const admin = createSupabaseAdminClient()!;
    const { data: tutor, error } = await admin
      .from("tutor_profiles")
      .select(`${PUBLIC_TUTOR_SELECT}, user_id, pincode`)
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
): Promise<TutorProfileUpsertResult> {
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
    const { data: bonusData, error: bonusError } = await admin.rpc(
      "award_profile_creation_bonus",
      { p_user_id: userId }
    );
    if (bonusError) {
      throw new Error(`Supabase profile creation bonus failed: ${bonusError.message}`);
    }
    return {
      tutor: {
        ...data,
        hourly_fee: Number(data.hourly_fee),
        rating: Number(data.rating),
      },
      profileCreationBonus: parseProfileCreationBonusResult(bonusData),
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
      return {
        tutor: updated,
        profileCreationBonus: awardLocalProfileCreationBonus(db, userId),
      };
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
    return {
      tutor: created,
      profileCreationBonus: awardLocalProfileCreationBonus(db, userId),
    };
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
