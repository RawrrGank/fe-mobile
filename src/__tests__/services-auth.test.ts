import { mockRegistrationCode, DEMO_RESET_OTP } from "@/mocks/auth";
import { auth } from "@/services/auth";
import { ApiError, useMock } from "@/services/http";

const OWNER = { identifier: "rina@kopisenja.id", password: "Pemilik123!" };
const NEW = (n: number) => ({ name: "Budi", email: `budi${n}@contoh.id`, phone: `0812345678${String(n).padStart(2, "0")}`, password: "Rahasia123" });
const reject = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};

describe("auth (mode mock)", () => {
  it("test ini berjalan dalam mode mock", () => {
    expect(useMock).toBe(true);
  });

  describe("login", () => {
    it("OWNER dengan kredensial benar mendapat sesi dan token Bearer", async () => {
      const session = await auth.login(OWNER);
      expect(session.user).toMatchObject({ role: "OWNER", email: "rina@kopisenja.id" });
      expect(session.tokens).toMatchObject({ tokenType: "Bearer", expiresIn: 900 });
      await expect(auth.me(session.tokens.accessToken)).resolves.toMatchObject({ role: "OWNER", isActive: true });
    });

    it("identifier dinormalkan (huruf kecil, spasi dibuang)", async () => {
      await expect(auth.login({ identifier: "  RINA@kopisenja.ID ", password: OWNER.password })).resolves.toBeDefined();
    });

    it("password salah -> 401 INVALID_CREDENTIALS", async () => {
      expect(await reject(auth.login({ identifier: OWNER.identifier, password: "salah" }))).toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
      await auth.login(OWNER); // reset hitungan gagal
    });

    it("lima kali salah mengunci akun 15 menit (429 ACCOUNT_LOCKED + Retry-After), bahkan untuk password benar", async () => {
      const identifier = "terkunci@contoh.id";
      await auth.login({ identifier, password: "Awal12345" }); // akun demo baru: password pertama dipakai
      for (let attempt = 1; attempt <= 4; attempt += 1) {
        expect(await reject(auth.login({ identifier, password: "salah" }))).toMatchObject({ status: 401 });
      }
      const locked = await reject(auth.login({ identifier, password: "salah" }));
      expect(locked).toMatchObject({ status: 429, code: "ACCOUNT_LOCKED" });
      expect(locked.retryAfterSeconds).toBeGreaterThan(14 * 60);
      expect(locked.retryAfterSeconds).toBeLessThanOrEqual(15 * 60);
      expect(await reject(auth.login({ identifier, password: "Awal12345" }))).toMatchObject({ status: 429, code: "ACCOUNT_LOCKED" });
    });

    it("akun terkunci terbuka lagi setelah 15 menit", async () => {
      jest.useFakeTimers({ now: Date.now() });
      try {
        const identifier = "buka@contoh.id";
        await auth.login({ identifier, password: "Awal12345" });
        for (let attempt = 0; attempt < 5; attempt += 1) await reject(auth.login({ identifier, password: "salah" }));
        jest.setSystemTime(Date.now() + 15 * 60_000 + 1000);
        await expect(auth.login({ identifier, password: "Awal12345" })).resolves.toBeDefined();
      } finally {
        jest.useRealTimers();
      }
    });

    it("cashierLogin dengan kode outlet salah -> 401 (POS belum aktif tidak dicek dulu)", async () => {
      expect(await reject(auth.cashierLogin({ outletCode: "salah", username: "k7q2.andi", password: "Kasir123!" })))
        .toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
    });
  });

  describe("register", () => {
    it("sukses mengembalikan userId UUID dan otpRequired", async () => {
      const result = await auth.register(NEW(1));
      expect(result.otpRequired).toBe(true);
      expect(result.userId).toMatch(/^[0-9a-f-]{36}$/);
      expect(mockRegistrationCode(NEW(1).email)).toMatch(/^\d{6}$/);
    });

    it("validasi field: nama kosong, email salah, HP tanpa 08, password lemah -> 422 dengan FieldError", async () => {
      const error = await reject(auth.register({ name: " ", email: "bukan-email", phone: "628123", password: "abc" }));
      expect(error).toMatchObject({ status: 422, code: "VALIDATION_ERROR" });
      expect(error.details?.map((detail) => detail.field).sort()).toEqual(["email", "name", "password", "phone"]);
    });

    it("password 8 karakter tanpa angka ditolak; nama > 100 karakter ditolak", async () => {
      const weak = await reject(auth.register({ ...NEW(2), password: "hurufsaja" }));
      expect(weak.details).toEqual([expect.objectContaining({ field: "password", code: "INVALID_FORMAT" })]);
      const long = await reject(auth.register({ ...NEW(2), name: "a".repeat(101) }));
      expect(long.details).toEqual([expect.objectContaining({ field: "name", code: "TOO_LONG" })]);
    });

    it("email milik akun demo ditolak (409 EMAIL_ALREADY_USED)", async () => {
      expect(await reject(auth.register({ ...NEW(3), email: "rina@kopisenja.id" }))).toMatchObject({ status: 409, code: "EMAIL_ALREADY_USED" });
    });

    it("email dan HP yang sudah terverifikasi ditolak, yang belum terverifikasi boleh daftar ulang", async () => {
      const user = NEW(4);
      await auth.register(user);
      // belum verifikasi -> boleh daftar ulang dengan data yang sama
      await expect(auth.register(user)).resolves.toMatchObject({ otpRequired: true });
      await auth.verifyOtp(user.email, mockRegistrationCode(user.email)!);

      expect(await reject(auth.register(user))).toMatchObject({ status: 409, code: "EMAIL_ALREADY_USED" });
      expect(await reject(auth.register({ ...user, email: "lain4@contoh.id" }))).toMatchObject({ status: 409, code: "PHONE_ALREADY_USED" });
    });

    it("login sebelum OTP diverifikasi ditolak (403 ACCOUNT_NOT_VERIFIED), setelah verifikasi berhasil", async () => {
      const user = NEW(5);
      await auth.register(user);
      expect(await reject(auth.login({ identifier: user.email, password: user.password }))).toMatchObject({ status: 403, code: "ACCOUNT_NOT_VERIFIED" });
      await auth.verifyOtp(user.email, mockRegistrationCode(user.email)!);
      await expect(auth.login({ identifier: user.email, password: user.password })).resolves.toMatchObject({ user: { role: "OWNER" } });
    });
  });

  describe("OTP registrasi", () => {
    it("OTP harus 6 digit (422 field otp), salah (OTP_INVALID), benar sukses, tidak bisa dipakai dua kali", async () => {
      const user = NEW(6);
      await auth.register(user);
      const code = mockRegistrationCode(user.email)!;

      expect(await reject(auth.verifyOtp(user.email, "12345"))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "otp" })] });
      expect(await reject(auth.verifyOtp(user.email, "12345a"))).toMatchObject({ status: 422, code: "VALIDATION_ERROR" });
      const wrong = code === "000000" ? "000001" : "000000";
      expect(await reject(auth.verifyOtp(user.email, wrong))).toMatchObject({ status: 422, code: "OTP_INVALID" });
      await expect(auth.verifyOtp(user.email, code)).resolves.toBeUndefined();
      expect(await reject(auth.verifyOtp(user.email, code))).toMatchObject({ status: 422, code: "OTP_EXPIRED" });
    });

    it("OTP kedaluwarsa setelah 5 menit", async () => {
      jest.useFakeTimers({ now: Date.now() });
      try {
        const user = NEW(7);
        await auth.register(user);
        const code = mockRegistrationCode(user.email)!;
        jest.setSystemTime(Date.now() + 5 * 60_000 + 1);
        expect(await reject(auth.verifyOtp(user.email, code))).toMatchObject({ code: "OTP_EXPIRED" });
      } finally {
        jest.useRealTimers();
      }
    });

    it("email tidak valid -> 422 field email; email belum terdaftar -> OTP_EXPIRED", async () => {
      expect(await reject(auth.verifyOtp("bukan-email", "123456"))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "email" })] });
      expect(await reject(auth.verifyOtp("tidakada@contoh.id", "123456"))).toMatchObject({ code: "OTP_EXPIRED" });
    });

    it("kirim ulang OTP menerbitkan kode baru, maksimal 3 kali per 15 menit (429 OTP_RESEND_LIMIT + Retry-After)", async () => {
      const user = NEW(8);
      await auth.register(user);
      const before = mockRegistrationCode(user.email);
      await auth.resendOtp(user.email);
      expect(mockRegistrationCode(user.email)).not.toBe(before);
      await auth.resendOtp(user.email);
      await auth.resendOtp(user.email);
      const limited = await reject(auth.resendOtp(user.email));
      expect(limited).toMatchObject({ status: 429, code: "OTP_RESEND_LIMIT" });
      expect(limited.retryAfterSeconds).toBeGreaterThan(0);
      expect(limited.retryAfterSeconds).toBeLessThanOrEqual(15 * 60);
    });

    it("kirim ulang untuk email yang tidak dikenal atau sudah terverifikasi tidak melakukan apa pun (anti enumerasi)", async () => {
      await expect(auth.resendOtp("tidakada@contoh.id")).resolves.toBeUndefined();
      await expect(auth.resendOtp("rina@kopisenja.id")).resolves.toBeUndefined();
      expect(mockRegistrationCode("tidakada@contoh.id")).toBeUndefined();
    });
  });

  describe("lupa dan reset password", () => {
    it("forgot -> verifikasi OTP -> reset -> login dengan password baru", async () => {
      const email = "rina@kopisenja.id";
      await auth.forgotPassword(email);
      expect(await reject(auth.verifyPasswordResetOtp(email, "000000"))).toMatchObject({ status: 422, code: "OTP_INVALID" });
      await expect(auth.verifyPasswordResetOtp(email, DEMO_RESET_OTP)).resolves.toBeUndefined();
      expect(await reject(auth.resetPassword({ email, otp: DEMO_RESET_OTP, newPassword: "lemah" }))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "newPassword" })] });
      await auth.resetPassword({ email, otp: DEMO_RESET_OTP, newPassword: "BaruAman123!" });
      // kode sekali pakai
      expect(await reject(auth.resetPassword({ email, otp: DEMO_RESET_OTP, newPassword: "BaruAman123!" }))).toMatchObject({ code: "OTP_INVALID" });
      expect(await reject(auth.login({ identifier: email, password: OWNER.password }))).toMatchObject({ status: 401 });
      await expect(auth.login({ identifier: email, password: "BaruAman123!" })).resolves.toBeDefined();
      // kembalikan password demo
      await auth.changePassword("t", "BaruAman123!", OWNER.password);
    });

    it("email yang tidak terdaftar tidak membocorkan keberadaan akun, tetapi OTP tetap tidak valid", async () => {
      await expect(auth.forgotPassword("asing@contoh.id")).resolves.toBeUndefined();
      expect(await reject(auth.verifyPasswordResetOtp("asing@contoh.id", DEMO_RESET_OTP))).toMatchObject({ code: "OTP_INVALID" });
    });

    it("format email salah ditolak 422", async () => {
      expect(await reject(auth.forgotPassword("bukan-email"))).toMatchObject({ status: 422 });
    });

    it("kode reset kedaluwarsa setelah 15 menit", async () => {
      jest.useFakeTimers({ now: Date.now() });
      try {
        await auth.forgotPassword("rina@kopisenja.id");
        jest.setSystemTime(Date.now() + 15 * 60_000 + 1);
        expect(await reject(auth.verifyPasswordResetOtp("rina@kopisenja.id", DEMO_RESET_OTP))).toMatchObject({ code: "OTP_EXPIRED" });
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe("ubah password OWNER", () => {
    beforeAll(async () => { await auth.login(OWNER); });

    it("password lama salah, password baru lemah, dan password sama ditolak dengan field yang tepat", async () => {
      const fields = async (oldPassword: string, next: string) =>
        (await reject(auth.changePassword("t", oldPassword, next))).details?.map((detail) => `${detail.field}:${detail.code}`);
      expect(await fields("salah", "Baru12345!")).toEqual(["oldPassword:INVALID"]);
      expect(await fields(OWNER.password, "lemah")).toEqual(["newPassword:WEAK"]);
      expect(await fields(OWNER.password, OWNER.password)).toEqual(["newPassword:SAME"]);
    });
  });

  it("refresh selalu menghasilkan token baru, logout tidak melempar", async () => {
    await expect(auth.refresh("apa-saja")).resolves.toMatchObject({ tokenType: "Bearer" });
    await expect(auth.logout({ accessToken: "a", refreshToken: "r", tokenType: "Bearer", expiresIn: 1 })).resolves.toBeUndefined();
    await expect(auth.logoutAll("a")).resolves.toBeUndefined();
  });
});
