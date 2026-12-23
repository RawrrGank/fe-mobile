import { resetMockApplication } from "@/mocks/onboarding";
import { useCategoryPick, useOnboarding } from "@/store/onboarding-store";
import type { Application } from "@/services/onboarding";

jest.mock("@/mocks/onboarding", () => ({ resetMockApplication: jest.fn() }));
let mockUseMock = true;
jest.mock("@/services/http", () => ({ get useMock() { return mockUseMock; } }));

beforeEach(() => {
  jest.clearAllMocks();
  useOnboarding.getState().reset();
  useCategoryPick.getState().pick(null);
  jest.clearAllMocks();
});

describe("onboarding-store", () => {
  it("state awal kosong dan status draft", () => {
    expect(useOnboarding.getState()).toMatchObject({
      accountNumber: "", phone: "", email: "", ktp: null, application: null, status: "draft",
      photos: {}, documentNumbers: {}, revisionNotes: [], returnToReview: false, passwordSet: false,
    });
  });

  it("set menggabungkan sebagian field tanpa menghapus yang lain", () => {
    useOnboarding.getState().set({ email: "a@b.co", phone: "812" });
    useOnboarding.getState().set({ phone: "813" });
    expect(useOnboarding.getState()).toMatchObject({ email: "a@b.co", phone: "813" });
  });

  it("reset mengembalikan semua field ke nilai awal", () => {
    useOnboarding.getState().set({ email: "a@b.co", status: "submitted" as never, returnToReview: true, photos: { KTP: {} as never } });
    useOnboarding.getState().reset();
    expect(useOnboarding.getState()).toMatchObject({ email: "", status: "draft", returnToReview: false, photos: {} });
  });

  it("reset tanpa draft pada mode mock mengosongkan aplikasi mock", () => {
    useOnboarding.getState().reset();
    expect(resetMockApplication).toHaveBeenCalledTimes(1);
  });

  it("reset dengan draft menyimpannya dan tidak mengosongkan aplikasi mock", () => {
    const draft = { id: "app1", status: "DRAFT" } as unknown as Application;
    useOnboarding.getState().reset(draft);
    expect(useOnboarding.getState().application).toBe(draft);
    expect(resetMockApplication).not.toHaveBeenCalled();
  });

  it("useCategoryPick menyimpan dan menghapus pilihan kategori", () => {
    const cat = { code: "c1", mcc: "5411", name: "Toko" };
    useCategoryPick.getState().pick(cat);
    expect(useCategoryPick.getState().category).toEqual(cat);
    useCategoryPick.getState().pick(null);
    expect(useCategoryPick.getState().category).toBeNull();
  });
});

describe("onboarding-store (mode API nyata)", () => {
  afterEach(() => { mockUseMock = true; });

  it("reset tanpa draft tidak menyentuh aplikasi mock", () => {
    mockUseMock = false;
    useOnboarding.getState().reset();
    expect(resetMockApplication).not.toHaveBeenCalled();
  });
});
