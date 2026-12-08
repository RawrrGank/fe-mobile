/** Route constants for the registration flow (prototype: "Langkah x dari 10"). */

/** Prototype registration has 10 steps ("Langkah x dari 10"). */
export const TOTAL_STEPS = 10;

/** Steps 1–4 happen before the account exists (/register), 5–10 after (/onboarding). */
export const STEP_ROUTES = {
  1: "/register/account",
  2: "/register/email",
  3: "/register/otp",
  4: "/register/password",
  5: "/onboarding/submission-type",
  6: "/onboarding/business-scale",
  7: "/onboarding/business-info",
  8: "/onboarding/address",
  9: "/onboarding/photos",
  10: "/onboarding/review",
} as const;

export type StepNumber = keyof typeof STEP_ROUTES;

export const stepRoute = (n: number) => STEP_ROUTES[Math.min(Math.max(n, 1), 10) as StepNumber];
