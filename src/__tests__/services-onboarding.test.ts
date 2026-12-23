import { REAPPLY_WAIT_MS } from "@/constants/onboarding";
import { resetMockApplication, simulateApplicationDecision } from "@/mocks/onboarding";
import { ApiError, useMock } from "@/services/http";
import {
  applicationFieldErrors,
  bankAccountError,
  documentTitles,
  isDocumentType,
  onboarding,
  photoTypes,
  revisionNotes,
  type Application,
} from "@/services/onboarding";
import type { Photo } from "@/types";

const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};
const T = "token";
const consent = { agreeTerms: true, agreeDataPrivacy: true };
const photo = (fileName: string, overrides: Partial<Photo> = {}): Photo => ({ uri: `file:///${fileName}`, fileName, sizeBytes: 1000, ...overrides });

async function completeDraft() {
  await onboarding.save(T, { owner: { name: "Rina" }, business: { businessName: "Kopi Senja" } });
  await onboarding.upload(T, "STORE_FRONT", photo("depan.jpg"));
  await onboarding.upload(T, "PRODUCT_PHOTO", photo("produk.png"));
}

beforeAll(() => {
  expect(useMock).toBe(true);
});
beforeEach(() => {
  resetMockApplication();
  jest.useRealTimers();
});

describe("onboarding (mode mock): cek rekening", () => {
  it("rekening tidak ditemukan, sudah terhubung, dan valid", async () => {
    await expect(onboarding.checkBankAccount({ accountNumber: "0000000000", phone: "0811" })).resolves.toEqual({ status: "NOT_FOUND", phoneMatches: null, holderNameMasked: null });
    await expect(onboarding.checkBankAccount({ accountNumber: "0000000001", phone: "0811" })).resolves.toMatchObject({ status: "ALREADY_LINKED" });
    await expect(onboarding.checkBankAccount({ accountNumber: "0000000002", phone: "0811" })).resolves.toMatchObject({ status: "VALID", phoneMatches: null });
  });

  it("HP cocok membuka nama pemilik tersamar; HP berbeda tidak", async () => {
    await expect(onboarding.checkBankAccount({ accountNumber: "1234567890", phone: "081234567890" })).resolves.toEqual({ status: "VALID", phoneMatches: true, holderNameMasked: "RI** LE*****" });
    await expect(onboarding.checkBankAccount({ accountNumber: "1234567890", phone: "089999999999" })).resolves.toEqual({ status: "VALID", phoneMatches: false, holderNameMasked: null });
  });
});

describe("onboarding (mode mock): draft dan ringkasan", () => {
  it("draft baru berstatus DRAFT dengan dokumen KYC awal; save menggabungkan data bertahap", async () => {
    await expect(onboarding.get(T)).resolves.toMatchObject({ status: "DRAFT", documents: [expect.objectContaining({ type: "KTP" }), expect.objectContaining({ type: "SELFIE_KTP" })] });
    await onboarding.save(T, { owner: { name: "Rina" } });
    const saved = await onboarding.save(T, { business: { businessName: "Kopi Senja" }, bankAccount: { accountNumber: "123" } });
    expect(saved).toMatchObject({ owner: { name: "Rina" }, business: { businessName: "Kopi Senja" }, bankAccount: { accountNumber: "123" } });
  });

  it("ringkasan belum lengkap menyebut foto usaha dan produk yang kurang", async () => {
    const summary = await onboarding.summary(T);
    expect(summary.complete).toBe(false);
    expect(summary.missing.map((entry) => entry.field)).toEqual(["STORE_FRONT", "PRODUCT_PHOTO"]);
  });

  it("NPWP atau NIB yang diisi mewajibkan dokumennya", async () => {
    await onboarding.save(T, { business: { npwp: "123456789012345", nib: "1234567890123" } });
    expect((await onboarding.summary(T)).missing.map((entry) => entry.field)).toEqual(["STORE_FRONT", "PRODUCT_PHOTO", "NPWP", "NIB"]);
    await completeDraft();
    await onboarding.upload(T, "NPWP", photo("npwp.pdf"));
    expect((await onboarding.summary(T)).missing.map((entry) => entry.field)).toEqual(["NIB"]);
  });

  it("submit dengan ringkasan belum lengkap ditolak (409 APPLICATION_INCOMPLETE) dan status tetap DRAFT", async () => {
    expect(await failure(onboarding.submit(T, consent))).toMatchObject({ status: 409, code: "APPLICATION_INCOMPLETE" });
    expect((await onboarding.get(T)).status).toBe("DRAFT");
  });

  it("kedua persetujuan wajib (422)", async () => {
    await completeDraft();
    expect(await failure(onboarding.submit(T, { agreeTerms: true, agreeDataPrivacy: false }))).toMatchObject({ status: 422 });
    expect(await failure(onboarding.submit(T, { agreeTerms: false, agreeDataPrivacy: true }))).toMatchObject({ status: 422 });
  });
});

describe("onboarding (mode mock): upload dokumen", () => {
  it("menolak MIME tidak didukung (415) dan > 5 MB (413)", async () => {
    expect(await failure(onboarding.upload(T, "STORE_FRONT", photo("a.gif")))).toMatchObject({ status: 415 });
    expect(await failure(onboarding.upload(T, "STORE_FRONT", photo("a.jpg", { sizeBytes: 5 * 1024 * 1024 + 1 })))).toMatchObject({ status: 413 });
    expect((await onboarding.get(T)).documents?.some((doc) => doc.type === "STORE_FRONT")).toBe(false);
  });

  it("JPG, PNG, dan PDF diterima; unggah ulang tipe yang sama mengganti dokumen lama", async () => {
    const first = await onboarding.upload(T, "STORE_FRONT", photo("a.jpg"));
    expect(first).toMatchObject({ type: "STORE_FRONT", reviewStatus: "PENDING", fileName: "a.jpg" });
    await onboarding.upload(T, "NPWP", photo("n.pdf"));
    const second = await onboarding.upload(T, "STORE_FRONT", photo("b.png"));
    const docs = (await onboarding.get(T)).documents!.filter((doc) => doc.type === "STORE_FRONT");
    expect(docs).toEqual([second]);
    expect(await failure(onboarding.preview(T, first.id))).toMatchObject({ status: 404 });
  });

  it("pratinjau memberi URL bertenggat 5 menit; hapus dokumen menghilangkannya; hapus yang tidak ada -> 404", async () => {
    const doc = await onboarding.upload(T, "PRODUCT_PHOTO", photo("p.jpg"));
    const preview = await onboarding.preview(T, doc.id);
    expect(preview.url).toBe("file:///p.jpg");
    expect(Date.parse(preview.expiresAt) - Date.now()).toBeGreaterThan(4 * 60_000);
    await onboarding.remove(T, doc.id);
    expect((await onboarding.get(T)).documents?.some((entry) => entry.id === doc.id)).toBe(false);
    expect(await failure(onboarding.remove(T, doc.id))).toMatchObject({ status: 404 });
  });
});

describe("onboarding (mode mock): pengiriman dan revisi", () => {
  it("submit lengkap -> SUBMITTED dengan nomor pengajuan dan riwayat; setelah itu terkunci", async () => {
    await completeDraft();
    const submitted = await onboarding.submit(T, consent);
    expect(submitted).toMatchObject({ status: "SUBMITTED", applicationNumber: "REG-DEMO-0001", consents: consent });
    expect(submitted.statusHistory).toEqual([expect.objectContaining({ status: "SUBMITTED" })]);

    expect(await failure(onboarding.save(T, { owner: { name: "X" } }))).toMatchObject({ status: 409, code: "INVALID_STATUS_TRANSITION" });
    expect(await failure(onboarding.upload(T, "STORE_FRONT", photo("x.jpg")))).toMatchObject({ status: 409, code: "DOCUMENT_NOT_REVISABLE" });
    expect(await failure(onboarding.remove(T, "mock-ktp"))).toMatchObject({ code: "DOCUMENT_NOT_REVISABLE" });
    expect(await failure(onboarding.submit(T, consent))).toMatchObject({ status: 409, code: "INVALID_STATUS_TRANSITION" });
  });

  it("keputusan hanya bisa disimulasikan setelah pengajuan dikirim", () => {
    expect(() => simulateApplicationDecision("APPROVED")).toThrow(ApiError);
    expect(() => simulateApplicationDecision("APPROVED")).toThrow("Pengajuan belum dikirim.");
  });

  it("revisi foto usaha: dokumen ditandai INVALID, hanya foto itu yang diminta, unggah ulang lalu kirim ulang", async () => {
    await completeDraft();
    await onboarding.submit(T, consent);
    simulateApplicationDecision("NEED_REVISION");

    const application = await onboarding.get(T);
    expect(application.status).toBe("NEED_REVISION");
    expect(application.documents?.find((doc) => doc.type === "STORE_FRONT")).toMatchObject({ reviewStatus: "INVALID" });
    expect(application.documents?.find((doc) => doc.type === "PRODUCT_PHOTO")).toMatchObject({ reviewStatus: "VALID" });
    expect(revisionNotes(application)).toEqual([expect.objectContaining({ type: "STOREFRONT", title: "Lokasi usaha", note: expect.stringContaining("Papan nama") })]);

    // belum diganti: ringkasan tidak lengkap dan submit tidak lolos
    expect((await onboarding.summary(T)).missing.map((entry) => entry.field)).toEqual(["STORE_FRONT"]);
    expect(await failure(onboarding.submit(T, consent))).toMatchObject({ code: "APPLICATION_INCOMPLETE" });

    await onboarding.upload(T, "STORE_FRONT", photo("baru.jpg"));
    expect((await onboarding.summary(T)).complete).toBe(true);
    const resubmitted = await onboarding.submit(T, consent);
    expect(resubmitted.status).toBe("SUBMITTED");
    expect(resubmitted.statusHistory?.map((entry) => entry.status)).toEqual(["SUBMITTED", "NEED_REVISION", "SUBMITTED"]);
  });

  it("persetujuan mengunci pengajuan dan semua dokumen menjadi VALID", async () => {
    await completeDraft();
    await onboarding.submit(T, consent);
    const approved = simulateApplicationDecision("APPROVED");
    expect(approved.status).toBe("APPROVED");
    expect(approved.documents?.every((doc) => doc.reviewStatus === "VALID")).toBe(true);
    expect(revisionNotes(approved)).toEqual([]);
  });

  it("ditolak: draft baru baru boleh dibuat setelah 30 hari; sebelum itu terkunci", async () => {
    await completeDraft();
    await onboarding.submit(T, consent);
    simulateApplicationDecision("REJECTED", new Date().toISOString());
    expect(await failure(onboarding.save(T, { owner: { name: "Coba lagi" } }))).toMatchObject({ status: 409, code: "INVALID_STATUS_TRANSITION" });

    resetMockApplication();
    await completeDraft();
    await onboarding.submit(T, consent);
    simulateApplicationDecision("REJECTED", new Date(Date.now() - REAPPLY_WAIT_MS - 1000).toISOString());
    const fresh = await onboarding.save(T, { owner: { name: "Pengajuan baru" } });
    expect(fresh.status).toBe("DRAFT");
    expect(fresh.documents?.map((doc) => doc.type)).toEqual(["KTP", "SELFIE_KTP"]);
  });

  it("reset: draft baru tidak membawa foto, data, atau status pengajuan sebelumnya", async () => {
    await completeDraft();
    await onboarding.submit(T, consent);
    const before = await onboarding.get(T);
    resetMockApplication();
    const after = await onboarding.get(T);
    expect(after.id).not.toBe(before.id);
    expect(after).toMatchObject({ status: "DRAFT" });
    expect(after.owner).toBeUndefined();
    expect(after.business).toBeUndefined();
    expect(after.documents?.map((doc) => doc.type)).toEqual(["KTP", "SELFIE_KTP"]);
    expect(await failure(onboarding.preview(T, "mock-document-1"))).toMatchObject({ status: 404 });
  });
});

describe("onboarding: referensi", () => {
  it("kategori usaha memuat code = mcc; kota memuat kode API untuk Jakarta Selatan", async () => {
    const categories = await onboarding.categories(T);
    expect(categories.length).toBeGreaterThan(0);
    expect(categories.every((entry) => entry.code === entry.mcc)).toBe(true);
    const cities = await onboarding.cities(T);
    expect(cities.find((city) => city.name === "Jakarta Selatan")).toMatchObject({ code: "3174", qrisLabel: "Jakarta Selatan" });
  });
});

describe("onboarding: helper murni", () => {
  it("bankAccountError memetakan kode galat rekening ke pesan", () => {
    expect(bankAccountError("BANK_ACCOUNT_NOT_FOUND")).toContain("tidak terdaftar");
    expect(bankAccountError("BANK_ACCOUNT_ALREADY_LINKED")).toContain("sudah dipakai");
    expect(bankAccountError("BANK_ACCOUNT_HOLDER_MISMATCH")).toContain("Nama pemilik");
    expect(bankAccountError("LAINNYA")).toBeUndefined();
    expect(bankAccountError()).toBeUndefined();
  });

  it("applicationFieldErrors: detail server diutamakan; galat rekening dipetakan ke field yang sesuai", () => {
    const withDetails = new ApiError(422, "x", "VALIDATION_ERROR", [{ field: "owner.nik", code: "INVALID", message: "NIK salah" }]);
    expect(applicationFieldErrors(withDetails)).toEqual({ "owner.nik": "NIK salah" });
    expect(applicationFieldErrors(new ApiError(409, "x", "BANK_ACCOUNT_NOT_FOUND"))).toEqual({ "bankAccount.accountNumber": expect.stringContaining("tidak terdaftar") });
    expect(applicationFieldErrors(new ApiError(409, "x", "BANK_ACCOUNT_ALREADY_LINKED"))).toHaveProperty(["bankAccount.accountNumber"]);
    expect(applicationFieldErrors(new ApiError(422, "x", "BANK_ACCOUNT_HOLDER_MISMATCH"))).toEqual({ "bankAccount.accountHolderName": expect.stringContaining("Nama pemilik") });
    expect(applicationFieldErrors(new ApiError(500, "x", "INTERNAL"))).toEqual({});
    expect(applicationFieldErrors(new Error("jaringan"))).toEqual({});
    // detail ada untuk kode rekening: detail menang, tidak ditimpa pesan bawaan
    const both = new ApiError(422, "x", "BANK_ACCOUNT_NOT_FOUND", [{ field: "bankAccount.accountNumber", code: "X", message: "Pesan server" }]);
    expect(applicationFieldErrors(both)).toEqual({ "bankAccount.accountNumber": "Pesan server" });
  });

  it("isDocumentType, documentTitles, dan photoTypes konsisten dengan kontrak API", () => {
    for (const type of ["KTP", "SELFIE_KTP", "NPWP", "NIB", "STORE_FRONT", "PRODUCT_PHOTO"]) expect(isDocumentType(type)).toBe(true);
    for (const type of ["STOREFRONT", "toString", "__proto__", ""]) expect(isDocumentType(type)).toBe(false);
    expect(photoTypes).toEqual({ KTP: "KTP", SELFIE_KTP: "SELFIE_KTP", STOREFRONT: "STORE_FRONT", PRODUCT_ACTIVITY: "PRODUCT_PHOTO", NPWP: "NPWP", NIB: "NIB" });
    expect(Object.keys(documentTitles).sort()).toEqual(Object.values(photoTypes).sort());
  });

  it("revisionNotes memakai pesan bawaan bila reviewNote kosong dan mengabaikan dokumen VALID/PENDING", () => {
    const application = {
      id: "a", status: "NEED_REVISION",
      documents: [
        { id: "1", type: "KTP", reviewStatus: "INVALID", reviewNote: null },
        { id: "2", type: "SELFIE_KTP", reviewStatus: "VALID" },
        { id: "3", type: "PRODUCT_PHOTO", reviewStatus: "PENDING" },
      ],
    } as Application;
    expect(revisionNotes(application)).toEqual([{ type: "KTP", title: "Foto KTP pemilik", note: "Unggah ulang dokumen ini." }]);
  });
});
