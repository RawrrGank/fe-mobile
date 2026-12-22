import { isEmail, passwordRules } from "@/lib/validation";
import type { AuthService, Tokens } from "@/services/auth";
import { ApiError, type FieldError } from "@/services/http";
import { mockCashierLogin, mockChangePassword } from "./pos";
import { checkMockLogin, clearMockLogin } from "./login-attempts";
import { MOCK_OWNER, mockActor, setMockActor } from "./session";

const tokens: Tokens = {
  accessToken: "mock-access",
  refreshToken: "mock-refresh",
  tokenType: "Bearer",
  expiresIn: 900,
};
type Registration = { userId: string; phone: string; verified: boolean };
const registrations = new Map<string, Registration>();
let lastRegistrationId = 0;
const ownerPasswords = new Map([["rina@kopisenja.id", "Pemilik123!"]]);
const resetCodes = new Map<string, number>();
export const DEMO_RESET_OTP = "123456";
const RESET_WINDOW = 15 * 60_000;
let ownerEmail = "rina@kopisenja.id";
const registrationOtp = new Map<string, { code: string; expiresAt: number }>();
let nextRegistrationCode = 123456;
const resendTimes = new Map<string, number[]>();

function invalid(details: FieldError[]) {
  return new ApiError(422, "Data yang dikirim tidak valid.", "VALIDATION_ERROR", details);
}

function issueRegistrationOtp(email: string) {
  registrationOtp.set(email, {
    code: String(nextRegistrationCode),
    expiresAt: Date.now() + 300_000,
  });
  nextRegistrationCode = nextRegistrationCode === 999999 ? 123456 : nextRegistrationCode + 1;
}

function consumeResend(addresses: string[]) {
  const now = Date.now();
  const recent = addresses.flatMap((email) => resendTimes.get(email) ?? [])
    .filter((time) => time > now - RESET_WINDOW);
  if (recent.length >= 3) {
    const retryAfter = Math.ceil((Math.min(...recent) + RESET_WINDOW - now) / 1000);
    throw new ApiError(429, "Batas kirim ulang OTP tercapai.", "OTP_RESEND_LIMIT", undefined, undefined, retryAfter);
  }
  return [...recent, now];
}

export function mockRegistrationCode(email: string) {
  return registrationOtp.get(email.trim().toLowerCase())?.code;
}

function validateEmail(email: string) {
  if (!isEmail(email)) {
    throw invalid([{ field: "email", code: "INVALID_FORMAT", message: "Format email tidak valid." }]);
  }
}

function validateNewPassword(password: string) {
  if (!passwordRules(password).every((rule) => rule.ok)) {
    throw invalid([{ field: "newPassword", code: "WEAK", message: "Password baru belum memenuhi semua syarat." }]);
  }
}

function verifyResetCode(email: string, otp: string) {
  const address = email.trim().toLowerCase();
  const expiresAt = resetCodes.get(address);
  if (expiresAt !== undefined && Date.now() >= expiresAt) {
    resetCodes.delete(address);
    throw new ApiError(422, "Kode OTP sudah kedaluwarsa. Minta kode baru.", "OTP_EXPIRED");
  }
  if (expiresAt === undefined || otp !== DEMO_RESET_OTP) {
    throw new ApiError(422, "Kode OTP salah atau sudah digunakan.", "OTP_INVALID");
  }
  return address;
}

export const mockAuth: AuthService = {
  login: async ({ identifier, password }) => {
    const address = identifier.trim().toLowerCase();
    const expected = ownerPasswords.get(address);
    checkMockLogin(address, expected === undefined ? !!password : password === expected);
    if (registrations.get(address)?.verified === false) {
      throw new ApiError(403, "Email belum terverifikasi.", "ACCOUNT_NOT_VERIFIED");
    }
    if (expected === undefined) ownerPasswords.set(address, password);
    setMockActor(MOCK_OWNER);
    ownerEmail = address;
    return { user: { role: "OWNER", name: MOCK_OWNER.name, email: address }, tokens };
  },
  cashierLogin: async ({ username, password, outletCode }) => {
    const cashier = mockCashierLogin(username, password, outletCode);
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
  changePassword: async (_token, oldPassword, newPassword) => {
    if (mockActor().role === "CASHIER") return mockChangePassword(oldPassword, newPassword);
    if (ownerPasswords.get(ownerEmail) !== oldPassword) {
      throw invalid([{ field: "oldPassword", code: "INVALID", message: "Password lama salah." }]);
    }
    validateNewPassword(newPassword);
    if (oldPassword === newPassword) {
      throw invalid([{ field: "newPassword", code: "SAME", message: "Password baru harus berbeda." }]);
    }
    ownerPasswords.set(ownerEmail, newPassword);
  },
  forgotPassword: async (email) => {
    validateEmail(email);
    const address = email.trim().toLowerCase();
    if (ownerPasswords.has(address)) resetCodes.set(address, Date.now() + RESET_WINDOW);
  },
  verifyPasswordResetOtp: async (email, otp) => {
    validateEmail(email);
    verifyResetCode(email, otp);
  },
  resetPassword: async ({ email, otp, newPassword }) => {
    validateEmail(email);
    validateNewPassword(newPassword);
    const address = verifyResetCode(email, otp);
    resetCodes.delete(address);
    ownerPasswords.set(address, newPassword);
    clearMockLogin(address);
  },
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
    const byEmail = registrations.get(address);
    if (address === "rina@kopisenja.id" || byEmail?.verified) {
      throw new ApiError(409, "Email sudah digunakan.", "EMAIL_ALREADY_USED");
    }
    const byPhone = [...registrations].find(([, account]) => account.phone === phone);
    if (byPhone?.[1].verified) {
      throw new ApiError(409, "Nomor HP sudah digunakan.", "PHONE_ALREADY_USED");
    }

    const existing = byEmail ?? byPhone?.[1];
    if (existing) {
      const replaced = [...new Set([address, byPhone?.[0] ?? address])];
      const recent = consumeResend(replaced);
      for (const oldAddress of replaced) {
        registrations.delete(oldAddress);
        registrationOtp.delete(oldAddress);
        ownerPasswords.delete(oldAddress);
        resendTimes.delete(oldAddress);
      }
      resendTimes.set(address, recent);
    }
    const userId = existing?.userId ?? `00000000-0000-4000-8000-${String(++lastRegistrationId).padStart(12, "0")}`;
    registrations.set(address, { userId, phone, verified: false });
    ownerPasswords.set(address, password);
    issueRegistrationOtp(address);
    return { userId, otpRequired: true };
  },
  verifyOtp: async (email, otp) => {
    validateEmail(email);
    const address = email.trim().toLowerCase();
    const challenge = registrationOtp.get(address);
    const registration = registrations.get(address);
    if (!registration || !challenge || challenge.expiresAt <= Date.now()) {
      throw new ApiError(422, "Kode OTP kedaluwarsa. Minta kode baru.", "OTP_EXPIRED");
    }
    if (!/^\d{6}$/.test(otp)) {
      throw invalid([{ field: "otp", code: "INVALID_FORMAT", message: "OTP harus terdiri dari 6 digit." }]);
    }
    if (otp !== challenge.code) throw new ApiError(422, "Kode OTP salah.", "OTP_INVALID");
    registration.verified = true;
    registrationOtp.delete(address);
  },
  resendOtp: async (email) => {
    validateEmail(email);
    const address = email.trim().toLowerCase();
    if (registrations.get(address)?.verified !== false) return;
    resendTimes.set(address, consumeResend([address]));
    issueRegistrationOtp(address);
  },
};
