import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { onboarding } from "@/services/onboarding";
import { applicationPatch, ApplicationFields, draftValues, identityFields, isApplicationField, type ApplicationField } from "../application-fields";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("@/store/session-store", () => ({
  withSession: jest.fn((request: (token: string) => unknown) => request("tok")),
  useSession: { getState: () => ({ tokens: { accessToken: "tok" } }) },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const { wrapper: Query } = createQueryWrapper();
const wrap = (ui: React.ReactElement) => <Query><SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider></Query>;

describe("isApplicationField", () => {
  it("mengenali field yang dikenal dan menolak yang lain", () => {
    expect(isApplicationField("owner.nik")).toBe(true);
    expect(isApplicationField("toString")).toBe(false);
    expect(isApplicationField("owner.unknown")).toBe(false);
  });
});

describe("draftValues", () => {
  it("meratakan draft menjadi section.key dan memformat lokasi", () => {
    const values = draftValues({
      owner: { name: "Budi", nik: "1234567890123456" },
      business: { businessName: "Warung", location: { lat: -6.1, lng: 106.8 } },
    });
    expect(values).toMatchObject({
      "owner.name": "Budi", "owner.nik": "1234567890123456", "business.businessName": "Warung",
      "business.location": "-6.1, 106.8",
    });
  });

  it("tanpa lokasi menghasilkan string kosong", () => {
    expect(draftValues({})["business.location"]).toBe("");
  });
});

describe("applicationPatch", () => {
  it("NIK harus 16 digit", () => {
    expect(applicationPatch(["owner.nik"], { "owner.nik": "123" }).errors["owner.nik"]).toBe("Masukkan 16 digit NIK.");
    const ok = applicationPatch(["owner.nik"], { "owner.nik": "1234567890123456" });
    expect(ok.errors).toEqual({});
    expect(ok.draft.owner?.nik).toBe("1234567890123456");
  });

  it("NIK tersamar yang tidak diubah dilewati", () => {
    const masked = "123456******3456";
    const result = applicationPatch(["owner.nik"], { "owner.nik": masked }, { "owner.nik": masked });
    expect(result).toEqual({ draft: {}, errors: {} });
  });

  it("rekening 6 sampai 20 digit", () => {
    expect(applicationPatch(["bankAccount.accountNumber"], { "bankAccount.accountNumber": "123" }).errors["bankAccount.accountNumber"])
      .toBe("Masukkan 6 sampai 20 digit rekening.");
    expect(applicationPatch(["bankAccount.accountNumber"], { "bankAccount.accountNumber": "123456" }).errors).toEqual({});
  });

  it("field teks wajib diisi", () => {
    expect(applicationPatch(["owner.name"], { "owner.name": "   " }).errors["owner.name"]).toBe("Wajib diisi.");
  });

  it("NPWP dan NIB opsional tetapi dicek formatnya bila diisi", () => {
    expect(applicationPatch(["business.npwp", "business.nib"], {}).errors).toEqual({});
    const bad = applicationPatch(["business.npwp", "business.nib"], { "business.npwp": "12", "business.nib": "12" });
    expect(bad.errors["business.npwp"]).toBe("Masukkan 15 atau 16 digit NPWP.");
    expect(bad.errors["business.nib"]).toBe("Masukkan 13 digit NIB.");
  });

  it("menghapus NPWP yang sudah ada menyimpan null", () => {
    const result = applicationPatch(["business.npwp"], { "business.npwp": "" }, { "business.npwp": "123456789012345" });
    expect(result.draft.business?.npwp).toBeNull();
  });

  it("nama tampilan QRIS ditolak bila terlalu panjang atau berkarakter khusus", () => {
    const long = applicationPatch(["business.displayNameQris"], { "business.displayNameQris": "A".repeat(26) });
    expect(long.errors["business.displayNameQris"]).toMatch(/Maksimal 25 karakter/);
    const odd = applicationPatch(["business.displayNameQris"], { "business.displayNameQris": "Warung @#" });
    expect(odd.errors["business.displayNameQris"]).toBeDefined();
    expect(applicationPatch(["business.displayNameQris"], { "business.displayNameQris": "Warung Budi" }).errors).toEqual({});
  });

  it("lokasi: format salah memberi error, format benar masuk draft", () => {
    expect(applicationPatch(["business.location"], { "business.location": "abc" }).errors["business.location"])
      .toBe("Masukkan lintang dan bujur yang valid, dipisahkan koma.");
    const ok = applicationPatch(["business.location"], { "business.location": "-6.1754, 106.8272" });
    expect(ok.draft.business?.location).toEqual({ lat: -6.1754, lng: 106.8272 });
  });

  it("nilai tidak berubah tidak masuk draft", () => {
    const result = applicationPatch(["owner.name"], { "owner.name": "Budi" }, { "owner.name": "Budi" });
    expect(result.draft).toEqual({});
  });

  it("identityFields terdaftar sebagai field yang dikenal", () => {
    expect(identityFields.every(isApplicationField)).toBe(true);
  });
});

describe("ApplicationFields", () => {
  afterEach(() => jest.restoreAllMocks());

  it("merender field teks dengan nilai, error, dan memanggil onChange", async () => {
    const onChange = jest.fn();
    await render(wrap(
      <ApplicationFields fields={["owner.name"]} values={{ "owner.name": "Budi" }}
        errors={{ "owner.name": "Wajib diisi." }} onChange={onChange} />,
    ));
    expect(screen.getByDisplayValue("Budi")).toBeTruthy();
    expect(screen.getByText("Wajib diisi.")).toBeTruthy();
    await fireEvent.changeText(screen.getByDisplayValue("Budi"), "Budi S");
    expect(onChange).toHaveBeenCalledWith("owner.name", "Budi S");
  });

  it("field numerik hanya menerima digit", async () => {
    const onChange = jest.fn();
    await render(wrap(<ApplicationFields fields={["owner.nik"]} values={{}} errors={{}} onChange={onChange} />));
    await fireEvent.changeText(screen.getByLabelText("NIK"), "12ab-34");
    expect(onChange).toHaveBeenCalledWith("owner.nik", "1234");
  });

  it("memuat daftar kategori dan kota dari service", async () => {
    jest.spyOn(onboarding, "categories").mockResolvedValue([{ code: "FNB", mcc: "5812", name: "Makanan" }]);
    jest.spyOn(onboarding, "cities").mockResolvedValue([{ code: "JKT", name: "Jakarta", qrisLabel: "JKT" }]);
    await render(wrap(
      <ApplicationFields fields={["business.businessType", "business.city"]}
        values={{ "business.businessType": "FNB" }} errors={{}} onChange={jest.fn()} />,
    ));
    await act(async () => {});
    expect(onboarding.categories).toHaveBeenCalledWith("tok");
    expect(onboarding.cities).toHaveBeenCalledWith("tok");
    expect(screen.getByText("Makanan")).toBeTruthy();
  });

  it("gagal memuat referensi menampilkan pesan error", async () => {
    jest.spyOn(onboarding, "categories").mockRejectedValue(new Error("Server mati"));
    await render(wrap(
      <ApplicationFields fields={["business.businessType"]} values={{}} errors={{}} onChange={jest.fn()} />,
    ));
    await act(async () => {});
    expect(await screen.findByText("Server mati")).toBeTruthy();
  });

  it("omzet memakai opsi statis tanpa memanggil service", async () => {
    const spy = jest.spyOn(onboarding, "categories");
    const fields: ApplicationField[] = ["business.monthlyTurnover"];
    await render(wrap(<ApplicationFields fields={fields} values={{}} errors={{}} onChange={jest.fn()} />));
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Omzet per bulan")).toBeTruthy();
  });
});
