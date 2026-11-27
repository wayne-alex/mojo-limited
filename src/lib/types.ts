// Enums
export type Role = "worker" | "client" | "admin";
export type JobStatus =
  | "draft" | "open" | "bid_accepted" | "in_progress"
  | "delivered" | "completed" | "disputed" | "cancelled";
export type BidStatus = "submitted" | "accepted" | "rejected" | "withdrawn";
export type WithdrawalStatus = "requested" | "processing" | "paid" | "failed";
export type NotificationKind =
  | "bid_accepted" | "bid_lost" | "delivered" | "approved"
  | "revision_requested" | "dispute_opened" | "dispute_resolved"
  | "withdrawal_paid" | "withdrawal_failed" | "rating_received" | "generic";

// Entities
export interface Skill {
  id: number;
  name: string;
}

export interface WorkerProfile {
  level: number;
  accuracy_score: string;
  avg_rating: string;
  completion_rate: string;
  completed_jobs: number;
  fraud_flag: boolean;
  full_name: string;
  id_number: string;
  mpesa_number: string;
  skills: Skill[];
  is_new_worker: boolean;
}

export interface ClientProfile {
  business_name: string;
  is_verified: boolean;
  auto_approved: boolean;
  avg_rating_given: string;
  jobs_posted: number;
}

export interface User {
  id: string;
  username: string;
  phone: string;
  email: string;
  role: Role;
  is_verified: boolean;
  default_currency?: string;
  worker_profile: WorkerProfile | null;
  client_profile: ClientProfile | null;
  date_joined: string;
}

export interface Tokens {
  access: string;
  refresh: string;
}
export interface AuthResponse {
  user: User;
  tokens: Tokens;
}

export interface SurveyQuestion {
  id: number;
  type: "multiple_choice" | "true_false" | "short_answer";
  question: string;
  options?: string[];
  correct_answer?: string;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  deadline: string;
  budget_min: string;
  budget_max: string;
  min_level: number;
  required_skills: Skill[];
  status: JobStatus;
  bid_window_ends_at: string;
  bid_count: number;
  pass_cost: number;
  agreed_price: string | null;
  revisions_used: number;
  delivered_at: string | null;
  auto_approve_at: string | null;
  completed_at: string | null;
  created_at: string;
  client_username: string;

  // New fields
  job_type: "freelance" | "survey";
  allow_ai: boolean;
  ai_score: string | number | null;
  attachment: string | null;
  delivery_text: string;
  delivery_file_url: string | null;
  survey_questions?: SurveyQuestion[] | null;
}

export interface JobFeedRow extends Job {
  locked: boolean;
  lock_reason: "level" | "skills" | "testing" | null;
  already_bid: boolean;
  can_bid: boolean;
}

export interface Bid {
  id: string;
  worker_username: string;
  worker_level: number;
  worker_rating: string;
  worker_completed: number;
  price: string;
  delivery_days: number;
  message: string;
  score_total: string;
  status: BidStatus;
  created_at: string;
}

export interface BidWithBreakdown extends Bid {
  score_breakdown: Record<string, number>;
}

export interface JobDetail extends Job {
  bids?: Bid[];
  my_bid?: Bid | null;
}

export interface Wallet {
  id: string;
  type: "client" | "worker_earnings" | "worker_pass" | "platform";
  pending_balance: string;
  available_balance: string;
}

export interface Notification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string;
  reference: string;
  read: boolean;
  created_at: string;
}

export interface Withdrawal {
  id: string;
  amount: string;
  status: WithdrawalStatus;
  mpesa_receipt: string;
  requested_at: string;
  resolved_at: string | null;
}

export interface PaystackInitiateResponse {
  pending_payment_id: string;
  reference: string;
  amount: string;
  status: string;
  authorization_url: string;
}

export interface ApiError {
  error?: string[];
  detail?: string;
  [field: string]: unknown;
}