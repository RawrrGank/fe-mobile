import { Platform } from "react-native";

import { MAX_UPLOAD_BYTES } from "@/constants/onboarding";
import { ApiError } from "@/services/http";
import {
  appendUploadFile,
  documentMime,
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
  productImageMime,
} from "@/services/upload";
import type { Photo } from "@/types";

const mockExists = { value: true };
jest.mock("expo-file-system", () => ({
  File: class {
    uri: string;
    constructor(uri: string) { this.uri = uri; }
    get exists() { return mockExists.value; }
  },
}));

const photo = (overrides: Partial<Photo> = {}): Photo => ({ uri: "file:///a.jpg", fileName: "a.jpg", sizeBytes: 1000, ...overrides });
const failure = (run: () => unknown) => {
  try { run(); } catch (error) { return error as ApiError; }
  throw new Error("tidak melempar");
};

describe("upload: konstanta", () => {
  it("batas dokumen 5 MB, foto produk 2 MB dan maksimal 3 foto", () => {
    expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
    expect(MAX_PRODUCT_IMAGE_BYTES).toBe(2 * 1024 * 1024);
    expect(MAX_PRODUCT_IMAGES).toBe(3);
  });
});

describe("documentMime (dokumen onboarding)", () => {
  it.each([
    ["ktp.jpg", "image/jpeg"], ["ktp.JPEG", "image/jpeg"], ["ktp.png", "image/png"], ["npwp.PDF", "application/pdf"],
  ])("menurunkan MIME dari ekstensi %s", (fileName, mime) => {
    expect(documentMime(photo({ fileName }))).toBe(mime);
  });

  it("memakai mimeType bawaan perangkat bila ada", () => {
    expect(documentMime(photo({ fileName: "tanpa-ekstensi", mimeType: "image/png" }))).toBe("image/png");
  });

  it("menerima berkas tepat 5 MB dan menolak lebih dari 5 MB (413 FILE_TOO_LARGE)", () => {
    expect(documentMime(photo({ sizeBytes: MAX_UPLOAD_BYTES }))).toBe("image/jpeg");
    const error = failure(() => documentMime(photo({ sizeBytes: MAX_UPLOAD_BYTES + 1 })));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 413, code: "FILE_TOO_LARGE" });
  });

  it.each([
    [{ fileName: "a.gif" }], [{ fileName: "a.webp" }], [{ fileName: "noext" }], [{ fileName: "a.jpg", mimeType: "image/gif" }],
  ])("menolak MIME tidak didukung %j (415)", (overrides) => {
    expect(failure(() => documentMime(photo(overrides)))).toMatchObject({ status: 415, code: "UNSUPPORTED_FILE_TYPE" });
  });

  it("ukuran dicek lebih dulu daripada tipe", () => {
    expect(failure(() => documentMime(photo({ fileName: "a.gif", sizeBytes: MAX_UPLOAD_BYTES + 1 })))).toMatchObject({ status: 413 });
  });
});

describe("productImageMime (foto produk)", () => {
  it.each([["a.jpg", "image/jpeg"], ["a.jpeg", "image/jpeg"], ["a.PNG", "image/png"]])("menerima %s", (fileName, mime) => {
    expect(productImageMime(photo({ fileName }))).toBe(mime);
  });

  it("menolak PDF (hanya JPG/PNG) dengan 415", () => {
    expect(failure(() => productImageMime(photo({ fileName: "a.pdf" })))).toMatchObject({ status: 415, code: "UNSUPPORTED_FILE_TYPE" });
    expect(failure(() => productImageMime(photo({ fileName: "a.pdf", mimeType: "application/pdf" })))).toMatchObject({ status: 415 });
  });

  it("batas tepat 2 MB lolos, 2 MB + 1 byte ditolak 413", () => {
    expect(productImageMime(photo({ sizeBytes: MAX_PRODUCT_IMAGE_BYTES }))).toBe("image/jpeg");
    expect(failure(() => productImageMime(photo({ sizeBytes: MAX_PRODUCT_IMAGE_BYTES + 1 })))).toMatchObject({ status: 413, code: "FILE_TOO_LARGE" });
  });

  it("berkas 3 MB valid untuk dokumen tetapi ditolak sebagai foto produk", () => {
    const big = photo({ sizeBytes: 3 * 1024 * 1024 });
    expect(documentMime(big)).toBe("image/jpeg");
    expect(() => productImageMime(big)).toThrow(ApiError);
  });
});

describe("appendUploadFile", () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
    mockExists.value = true;
    jest.restoreAllMocks();
  });

  it("native: menambahkan File ke field `file`", async () => {
    Platform.OS = "ios";
    const form = { append: jest.fn() } as unknown as FormData;
    await appendUploadFile(form, photo());
    expect(form.append).toHaveBeenCalledWith("file", expect.objectContaining({ uri: "file:///a.jpg" }));
  });

  it("native: berkas tidak ada -> error yang bisa dibaca pengguna", async () => {
    Platform.OS = "ios";
    mockExists.value = false;
    await expect(appendUploadFile({ append: jest.fn() } as unknown as FormData, photo())).rejects.toThrow("tidak dapat dibaca");
  });

  it("web: mengambil blob dari uri dan memakai nama berkas", async () => {
    Platform.OS = "web";
    const blob = { size: 1 };
    (globalThis as { fetch: unknown }).fetch = jest.fn(async () => ({ ok: true, blob: async () => blob }));
    const form = { append: jest.fn() } as unknown as FormData;
    await appendUploadFile(form, photo({ uri: "blob:abc", fileName: "foto.png" }));
    expect(form.append).toHaveBeenCalledWith("file", blob, "foto.png");
  });

  it("web: fetch uri gagal -> error yang bisa dibaca pengguna", async () => {
    Platform.OS = "web";
    (globalThis as { fetch: unknown }).fetch = jest.fn(async () => ({ ok: false }));
    await expect(appendUploadFile({ append: jest.fn() } as unknown as FormData, photo())).rejects.toThrow("tidak dapat dibaca");
  });
});
