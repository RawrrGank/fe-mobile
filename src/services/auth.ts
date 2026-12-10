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
type Session = { user: { name: string; email?: string | null; merchantId?: string | null }; tokens: Tokens };
export type AuthService = {
  login: (body: Credentials) => Promise<Session>;
  refresh: (refreshToken: string) => Promise<Tokens>;
  logout: (tokens: Tokens) => Promise<void>;
  register: (body: Registration) => Promise<{ userId: string; otpRequired: true }>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
};

const realAuth: AuthService = {
  login: (body) => data("/auth/login", { method: "POST", body }),
  refresh: (refreshToken) => data("/auth/refresh", { method: "POST", body: { refreshToken } }),
  logout: ({ accessToken, refreshToken }) =>
    http("/auth/logout", { method: "POST", body: { refreshToken }, token: accessToken }),
  register: (body) => data("/auth/register", { method: "POST", body }),
  verifyOtp: (email, otp) =>
    http("/auth/otp/verify", { method: "POST", body: { email, otp, purpose: "REGISTRATION" } }),
  resendOtp: (email) =>
    http("/auth/otp/resend", { method: "POST", body: { email, purpose: "REGISTRATION" } }),
};

export const auth = useMock ? mockAuth : realAuth;
