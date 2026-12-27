import type { OutletRef } from "@/types";
import { mockAuth } from "@/mocks/auth";
import { data, http, useMock } from "./http";

export type Tokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
};

export type Credentials = { identifier: string; password: string };
export type Registration = { name: string; email: string; phone: string; password: string };
export type Me = {
  id?: string;
  role: "OWNER" | "CASHIER" | "VERIFIER" | "SUPER_ADMIN";
  name: string;
  email?: string | null;
  phone?: string | null;
  username?: string | null;
  outletId?: string | null;
  outlet?: OutletRef | null;
  merchantId?: string | null;
  isActive?: boolean;
  mustChangePassword?: boolean;
  /** TODO(BE): batas diskon kasir dalam persen, lihat docs/batas-diskon-kasir-handoff.md. */
  maxDiscountPercent?: number | null;
  lastLoginAt?: string | null;
};
type Session = { user: Me; tokens: Tokens };
export type AuthService = {
  login: (body: Credentials) => Promise<Session>;
  cashierLogin: (body: { outletCode: string; username: string; password: string }) => Promise<Session>;
  refresh: (refreshToken: string, signal?: AbortSignal) => Promise<Tokens>;
  logout: (tokens: Tokens) => Promise<void>;
  logoutAll: (token: string) => Promise<void>;
  me: (token: string, signal?: AbortSignal) => Promise<Me>;
  changePassword: (token: string, oldPassword: string, newPassword: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  verifyPasswordResetOtp: (email: string, otp: string) => Promise<void>;
  resetPassword: (body: { email: string; otp: string; newPassword: string }) => Promise<void>;
  register: (body: Registration) => Promise<{ userId: string; otpRequired: true }>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
};

const realAuth: AuthService = {
  login: (body) => data("/auth/login", { method: "POST", body }),
  cashierLogin: (body) => data("/auth/cashier/login", { method: "POST", body }),
  refresh: (refreshToken, signal) => data("/auth/refresh", { method: "POST", body: { refreshToken }, signal }),
  logout: ({ accessToken, refreshToken }) =>
    http("/auth/logout", { method: "POST", body: { refreshToken }, token: accessToken }),
  logoutAll: (token) => http("/auth/logout-all", { method: "POST", token }),
  me: (token, signal) => data("/auth/me", { token, signal }),
  changePassword: (token, oldPassword, newPassword) =>
    http("/auth/me/password", { method: "PATCH", body: { oldPassword, newPassword }, token }),
  forgotPassword: (email) => http("/auth/password/forgot", { method: "POST", body: { email } }),
  verifyPasswordResetOtp: (email, otp) =>
    http("/auth/otp/verify", { method: "POST", body: { email, otp, purpose: "PASSWORD_RESET" } }),
  resetPassword: (body) => http("/auth/password/reset", { method: "POST", body }),
  register: (body) => data("/auth/register", { method: "POST", body }),
  verifyOtp: (email, otp) =>
    http("/auth/otp/verify", { method: "POST", body: { email, otp, purpose: "REGISTRATION" } }),
  resendOtp: (email) =>
    http("/auth/otp/resend", { method: "POST", body: { email, purpose: "REGISTRATION" } }),
};

export const auth = useMock ? mockAuth : realAuth;
