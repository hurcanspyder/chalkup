export type BudgetFrequency = "Per Hour" | "Per Month" | "Fixed Project";
export type TeachingMode = "Online" | "In-Person" | "Both";
export type RequestMode = "Online" | "In-Person" | "Hybrid";
export type InstructorPricingUnit = "hour" | "session";
export type ContactPreference = "phone" | "email" | "whatsapp";
export type VerificationType =
  | "email"
  | "phone"
  | "identity"
  | "qualification"
  | "certification";

export interface InstructorPortfolioItem {
  id?: string;
  media_type: "image" | "video";
  external_url: string;
  caption?: string | null;
}

export interface InstructorVerificationSummary {
  verification_type: VerificationType;
  status: "pending" | "verified" | "rejected" | "expired";
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "tutor" | "student";
  credits_balance: number; // Stored as NUMERIC(10, 1)
  avatar_url?: string | null;
  account_status?: "active" | "suspended";
  suspension_reason?: string | null;
  created_at: string;
}

export interface TutorReview {
  id: string;
  tutor_id: string;
  reviewer_user_id?: string | null;
  requirement_id?: string | null;
  moderation_status?: "legacy" | "pending" | "approved" | "rejected";
  reviewer_name: string;
  reviewer_context: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface TutorProfile {
  id: string;
  user_id: string;
  slug: string;
  full_name: string;
  headline: string;
  bio: string;
  education: string;
  subjects: string[];
  hourly_fee: number;
  teaching_mode: TeachingMode;
  city: string;
  availability: string;
  years_experience: number;
  rating: number;
  reviews_count: number;
  verified: boolean;
  verification_statuses?: InstructorVerificationSummary[];
  avatar_url?: string | null;
  languages: string[];
  state?: string | null;
  pincode?: string | null;
  service_areas?: string[];
  category_details?: Record<string, string>;
  pricing_unit?: InstructorPricingUnit;
  session_duration_minutes?: number | null;
  portfolio_items?: InstructorPortfolioItem[];
  created_at: string;
  updated_at: string;
  reviews?: TutorReview[];
}

export type PublicTutorProfile = Omit<TutorProfile, "user_id" | "pincode">;

export interface StudentPrivateContact {
  request_id: string;
  full_name: string;
  phone: string;
  email: string;
}

export interface StudentRequestPublic {
  id: string;
  student_display_name: string;
  city: string;
  mode: RequestMode;
  subjects: string[];
  headline: string;
  description: string;
  budget_amount: number;
  budget_frequency: BudgetFrequency;
  unlock_cost: number;
  preferred_timings: string;
  level: string;
  status: "open" | "closed";
  created_at: string;
  is_unlocked: boolean;
  masked_phone: string;
  masked_email: string;
  unlocked_contact?: {
    full_name: string;
    phone: string;
    email: string;
  } | null;
}

export interface StudentRequestPage {
  requests: StudentRequestPublic[];
  total: number;
  page: number;
  page_size: number;
}

export interface PublicTutorPage {
  tutors: PublicTutorProfile[];
  total: number;
  page: number;
  page_size: number;
}

export interface RequirementResponseSummary {
  id: string;
  requirement_id: string;
  instructor_profile_id: string;
  instructor_name: string;
  instructor_slug: string;
  instructor_avatar_url?: string | null;
  message: string;
  status: "pending" | "accepted" | "declined" | "withdrawn";
  created_at: string;
  updated_at: string;
}

export interface LearnerRequirementDashboardEntry {
  request: StudentRequestPublic;
  contact_preferences: ContactPreference[];
  private_contact: StudentPrivateContact | null;
  responses: RequirementResponseSummary[];
}

export interface SavedInstructorSummary {
  id: string;
  slug: string;
  full_name: string;
  headline: string;
  city: string;
  avatar_url?: string | null;
  subjects: string[];
  hourly_fee: number;
  pricing_unit?: InstructorPricingUnit;
  session_duration_minutes?: number | null;
}

export interface MarketplaceNotification {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface InstructorLeadHistory {
  request_id: string;
  headline: string;
  city: string;
  mode: RequestMode;
  budget_amount: number;
  budget_frequency: BudgetFrequency;
  credits_spent: number;
  unlocked_at: string;
  contact: StudentPrivateContact | null;
}

export interface InstructorDashboardData {
  profile: TutorProfile | null;
  credits_balance: number;
  responses: RequirementResponseSummary[];
  leads: InstructorLeadHistory[];
  inquiries: TutorInquiry[];
  transactions: CreditTransaction[];
  profile_views: number;
  saved_count: number;
  notifications: MarketplaceNotification[];
}

export interface AdminReviewQueueItem {
  id: string;
  tutor_id: string;
  tutor_name: string;
  tutor_slug: string;
  reviewer_name: string;
  reviewer_context: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface AdminVerificationQueueItem {
  id: string;
  instructor_profile_id: string;
  instructor_name: string;
  verification_type: VerificationType;
  status: "pending" | "verified" | "rejected" | "expired";
  evidence_path: string | null;
  created_at: string;
}

export interface AdminLeadReportQueueItem {
  id: string;
  requirement_id: string;
  headline: string;
  reason: string;
  details: string | null;
  status: "pending" | "reviewed" | "dismissed";
  created_at: string;
}

export interface AdminDashboardData {
  total_accounts: number;
  suspended_accounts: number;
  open_requirements: number;
  pending_reviews: AdminReviewQueueItem[];
  pending_verifications: AdminVerificationQueueItem[];
  pending_reports: AdminLeadReportQueueItem[];
}

export interface UnlockedContactRecord {
  id: string;
  tutor_id: string;
  request_id: string;
  credits_spent: number;
  created_at: string;
}

export interface CreditTransaction {
  id: string;
  user_id: string;
  type: "credit_purchase" | "lead_unlock" | "bonus" | "refund";
  amount_credits: number;
  amount_inr: number;
  pack_name?: string | null;
  description: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  status: "pending" | "completed" | "failed";
  created_at: string;
}

export interface TutorInquiry {
  id: string;
  tutor_id: string;
  student_name: string;
  student_email: string;
  student_phone: string;
  preferred_mode: string;
  message: string;
  created_at: string;
}

export interface LearningSkill {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string | null;
  display_order: number;
}

export interface LearningCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  display_order: number;
  skills: LearningSkill[];
}

export interface LearningCatalog {
  categories: LearningCategory[];
  status: "ready" | "migration-required" | "local-demo";
}
