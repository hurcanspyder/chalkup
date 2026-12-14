export type BudgetFrequency = "Per Hour" | "Per Month" | "Fixed Project";
export type TeachingMode = "Online" | "In-Person" | "Both";
export type RequestMode = "Online" | "In-Person" | "Hybrid";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "tutor" | "student";
  credits_balance: number; // Stored as NUMERIC(10, 1)
  avatar_url?: string | null;
  created_at: string;
}

export interface TutorReview {
  id: string;
  tutor_id: string;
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
  avatar_url?: string | null;
  languages: string[];
  created_at: string;
  updated_at: string;
  reviews?: TutorReview[];
}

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
