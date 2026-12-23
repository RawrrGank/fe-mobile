import { STEP_ROUTES, TOTAL_STEPS, stepRoute } from "@/lib/routing";

describe("routing", () => {
  it("TOTAL_STEPS sama dengan jumlah rute langkah", () => {
    expect(TOTAL_STEPS).toBe(10);
    expect(Object.keys(STEP_ROUTES)).toHaveLength(TOTAL_STEPS);
  });

  it("langkah 1-4 di /register dan 5-10 di /onboarding", () => {
    for (let n = 1; n <= 4; n++) expect(stepRoute(n)).toMatch(/^\/register\//);
    for (let n = 5; n <= 10; n++) expect(stepRoute(n)).toMatch(/^\/onboarding\//);
  });

  it("stepRoute memetakan nomor ke rute yang benar", () => {
    expect(stepRoute(1)).toBe("/register/account");
    expect(stepRoute(10)).toBe("/onboarding/review");
  });

  it("stepRoute menjepit nomor di luar rentang", () => {
    expect(stepRoute(0)).toBe(STEP_ROUTES[1]);
    expect(stepRoute(-5)).toBe(STEP_ROUTES[1]);
    expect(stepRoute(11)).toBe(STEP_ROUTES[10]);
    expect(stepRoute(999)).toBe(STEP_ROUTES[10]);
  });
});
