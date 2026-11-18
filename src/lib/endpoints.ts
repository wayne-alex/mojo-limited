/**
 * Endpoints the worker redesign needs that the backend may not have yet.
 * When the Django side is ready, change them here and nowhere else.
 */
export const ENDPOINTS = {
  /** PATCH {username, email, phone, full_name, id_number, mpesa_number} */
  profile: "/api/auth/profile/",
  /** POST {old_password, new_password} */
  changePassword: "/api/auth/password/change/",
  /** GET -> Transaction[] | { results: Transaction[] } */
  transactions: "/api/payouts/transactions/",
} as const;

/** Set NEXT_PUBLIC_USE_MOCKS=1 in .env.local to preview screens with sample data. */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "1";