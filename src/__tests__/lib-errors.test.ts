import { errorMessage, fieldErrors } from "@/lib/errors";
import { ApiError } from "@/services/http";

describe("errors", () => {
  it("errorMessage memakai pesan Error bila ada", () => {
    expect(errorMessage(new Error("Gagal koneksi"))).toBe("Gagal koneksi");
  });

  it("errorMessage memakai fallback untuk pesan kosong atau non-Error", () => {
    expect(errorMessage(new Error(""))).toBe("Silakan coba lagi.");
    expect(errorMessage("string")).toBe("Silakan coba lagi.");
    expect(errorMessage(null, "Custom")).toBe("Custom");
  });

  it("errorMessage mengenali ApiError sebagai Error", () => {
    expect(errorMessage(new ApiError(500, "Server error"))).toBe("Server error");
  });

  it("fieldErrors memetakan details ke objek field -> pesan", () => {
    const err = new ApiError(422, "x", "VALIDATION_FAILED", [
      { field: "email", code: "INVALID", message: "Email salah" },
      { field: "phone", code: "INVALID", message: "HP salah" },
    ]);
    expect(fieldErrors(err)).toEqual({ email: "Email salah", phone: "HP salah" });
  });

  it("fieldErrors mempertahankan pesan pertama untuk field yang sama", () => {
    const err = new ApiError(422, "x", undefined, [
      { field: "email", code: "A", message: "pertama" },
      { field: "email", code: "B", message: "kedua" },
    ]);
    expect(fieldErrors(err)).toEqual({ email: "pertama" });
  });

  it("fieldErrors mengembalikan objek kosong tanpa details atau bukan ApiError", () => {
    expect(fieldErrors(new ApiError(500, "x"))).toEqual({});
    expect(fieldErrors(new Error("x"))).toEqual({});
    expect(fieldErrors(undefined)).toEqual({});
  });
});
