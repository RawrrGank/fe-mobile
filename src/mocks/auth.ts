import { isEmail } from "@/lib/validation";
import type { AuthService, Tokens } from "@/services/auth";
import { ApiError, type FieldError } from "@/services/http";
import { mockCashierLogin, mockChangePassword } from "./pos";
import { MOCK_OWNER, mockActor, setMockActor } from "./session";

const tokens: Tokens = {
  accessToken: "mock-access",
  refreshToken: "mock-refresh",
  tokenType: "Bearer",
  expiresIn: 900,
};
const registrations = new Map<string, string>();
let ownerEmail = "rina@kopisenja.id";
const resendTimes = new Map<string, number[]>();

function invalid(details: FieldError[]) {
  return new ApiError(422, "Data yang dikirim tidak valid.", "VALIDATION_ERROR", details);
}

function validateEmail(email: string) {
  if (!isEmail(email)) {
    throw invalid([{ field: "email", code: "INVALID_FORMAT", message: "Format email tidak valid." }]);
  }
}

export const mockAuth: AuthService = {
  login: async ({ identifier }) => {
    setMockActor(MOCK_OWNER);
    ownerEmail = identifier;
    return { user: { role: "OWNER", name: MOCK_OWNER.name, email: identifier }, tokens };
  },
  cashierLogin: async ({ username, password }) => {
    const cashier = mockCashierLogin(username, password);
    return { user: { ...cashier, role: "CASHIER", email: null }, tokens };
  },
  refresh: async () => tokens,
  logout: async () => {},
  logoutAll: async () => {},
  me: async () => {
    const actor = mockActor();
    return actor.role === "OWNER"
      ? { role: "OWNER", name: actor.name, email: ownerEmail, phone: "081234567890", isActive: true }
      : { id: actor.id ?? undefined, role: "CASHIER", name: actor.name, isActive: true };
  },
  changePassword: async (_token, oldPassword, newPassword) => mockChangePassword(oldPassword, newPassword),
  register: async ({ name, email, phone, password }) => {
    const details: FieldError[] = [];
    if (!name.trim()) {
      details.push({ field: "name", code: "REQUIRED", message: "Nama wajib diisi." });
    } else if (name.length > 100) {
      details.push({ field: "name", code: "TOO_LONG", message: "Nama maksimal 100 karakter." });
    }
    if (!isEmail(email)) {
      details.push({ field: "email", code: "INVALID_FORMAT", message: "Format email tidak valid." });
    }
    if (!/^08[0-9]{8,13}$/.test(phone)) {
      details.push({ field: "phone", code: "INVALID_FORMAT", message: "Nomor HP harus diawali 08." });
    }
    if (password.length < 8) {
      details.push({ field: "password", code: "TOO_SHORT", message: "Password minimal 8 karakter." });
    } else if (!/[a-z]/i.test(password) || !/[0-9]/.test(password)) {
      details.push({ field: "password", code: "INVALID_FORMAT", message: "Password minimal 8 karakter dan mengandung huruf serta angka." });
    }
    if (details.length) throw invalid(details);
    const address = email.trim().toLowerCase();
    if (registrations.has(address)) throw new ApiError(409, "Email sudah digunakan.", "EMAIL_ALREADY_USED");
    if ([...registrations.values()].includes(phone)) {
      throw new ApiError(409, "Nomor HP sudah digunakan.", "PHONE_ALREADY_USED");
    }
    registrations.set(address, phone);
    return { userId: "00000000-0000-4000-8000-000000000001", otpRequired: true };
  },
  verifyOtp: async (email, otp) => {
    validateEmail(email);
    // TODO(BE): mock menerima setiap kode 6 digit selama demo memakai OTP sebelum registrasi.
    if (!/^\d{6}$/.test(otp)) {
      throw invalid([{ field: "otp", code: "INVALID_FORMAT", message: "OTP harus terdiri dari 6 digit." }]);
    }
  },
  resendOtp: async (email) => {
    validateEmail(email);
    const address = email.trim().toLowerCase();
    const now = Date.now();
    const recent = (resendTimes.get(address) ?? []).filter((time) => now - time < 15 * 60_000);
    if (recent.length >= 3) throw new ApiError(429, "Batas kirim ulang OTP tercapai.", "OTP_RESEND_LIMIT");
    resendTimes.set(address, [...recent, now]);
  },
};
