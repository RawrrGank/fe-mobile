
type FakeFile = { exists: boolean; create: jest.Mock; write: jest.Mock; textSync: jest.Mock };

function load(os: string, file: Partial<FakeFile> = {}) {
  jest.resetModules();
  const fake: FakeFile = { exists: false, create: jest.fn(), write: jest.fn(), textSync: jest.fn(() => ""), ...file };
  jest.doMock("expo-file-system", () => ({ File: jest.fn(() => fake), Paths: { document: "/doc" } }));
  jest.doMock("react-native", () => ({ Platform: { OS: os } }));
  return {
    fake,
    welcome: require("@/lib/welcome-seen") as typeof import("@/lib/welcome-seen"),
    outlet: require("@/lib/cashier-outlet-code") as typeof import("@/lib/cashier-outlet-code"),
  };
}

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("cashier-outlet-code", () => {
  it("outletCodePattern menerima format abcd-12 saja", () => {
    const { outlet } = load("ios");
    expect(outlet.outletCodePattern.test("ab12-34")).toBe(true);
    for (const v of ["AB12-34", "ab12-3", "ab1-34", "ab12_34", "ab12-345", ""]) expect(outlet.outletCodePattern.test(v)).toBe(false);
  });

  it("native: membaca isi file bila ada, kosong bila tidak", () => {
    expect(load("ios", { exists: true, textSync: jest.fn(() => "ab12-34") }).outlet.readOutletCode()).toBe("ab12-34");
    expect(load("ios", { exists: false }).outlet.readOutletCode()).toBe("");
  });

  it("native: membuat file bila belum ada lalu menulis kode", () => {
    const { outlet, fake } = load("android", { exists: false });
    outlet.rememberOutletCode("ab12-34");
    expect(fake.create).toHaveBeenCalled();
    expect(fake.write).toHaveBeenCalledWith("ab12-34");
  });

  it("native: tidak membuat ulang file yang sudah ada", () => {
    const { outlet, fake } = load("ios", { exists: true });
    outlet.rememberOutletCode("ab12-34");
    expect(fake.create).not.toHaveBeenCalled();
    expect(fake.write).toHaveBeenCalledWith("ab12-34");
  });

  it("native: kegagalan baca/tulis tidak melempar", () => {
    const boom = { exists: true, textSync: jest.fn(() => { throw new Error("io"); }), write: jest.fn(() => { throw new Error("io"); }) };
    const { outlet } = load("ios", boom);
    expect(outlet.readOutletCode()).toBe("");
    expect(() => outlet.rememberOutletCode("x")).not.toThrow();
  });

  it("web: memakai localStorage", () => {
    const data = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v),
    };
    const { outlet } = load("web");
    expect(outlet.readOutletCode()).toBe("");
    outlet.rememberOutletCode("ab12-34");
    expect(outlet.readOutletCode()).toBe("ab12-34");
  });
});

describe("welcome-seen", () => {
  it("native: status mengikuti keberadaan file", () => {
    expect(load("ios", { exists: true }).welcome.readWelcomeSeen()).toBe(true);
    expect(load("ios", { exists: false }).welcome.readWelcomeSeen()).toBe(false);
  });

  it("native: markWelcomeSeen membuat file dan menulis 1", () => {
    const { welcome, fake } = load("ios", { exists: false });
    welcome.markWelcomeSeen();
    expect(fake.create).toHaveBeenCalled();
    expect(fake.write).toHaveBeenCalledWith("1");
  });

  it("native: error disenyapkan", () => {
    const { welcome } = load("ios", { create: jest.fn(() => { throw new Error("io"); }) });
    expect(() => welcome.markWelcomeSeen()).not.toThrow();
  });

  it("web: membaca dan menulis flag di localStorage", () => {
    const data = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v),
    };
    const { welcome } = load("web");
    expect(welcome.readWelcomeSeen()).toBe(false);
    welcome.markWelcomeSeen();
    expect(welcome.readWelcomeSeen()).toBe(true);
  });

  it("web tanpa localStorage: false dan tidak melempar", () => {
    const { welcome } = load("web");
    expect(welcome.readWelcomeSeen()).toBe(false);
    expect(() => welcome.markWelcomeSeen()).not.toThrow();
  });
});
