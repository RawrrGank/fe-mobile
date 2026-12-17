import type { OutletChange, OutletDetail, OutletHistory, OutletService, PendingOutletChange } from "@/services/outlets";

import { pushMockNotification } from "./notifications";
import { mockCashiersAt } from "./pos";
import { mockActor } from "./session";
import { mockOutletHasPendingPayments } from "./payments";
import { SETTLEMENT_ACCOUNTS } from "./fixtures";
import { getMockOutlet, mockAccountChanges, mockOutletDetails, mockOutletList, outletFailure, outletRef } from "./outlet-state";

const history = new Map<string, OutletHistory[]>();
const pending = new Map<string, {
  request: OutletChange;
  response: PendingOutletChange;
  version?: number;
  attempts: number;
}>();
const resends = new Map<string, number[]>();
let sequence = 2;
let changeSequence = 0;

function validate(change: OutletChange, current?: OutletDetail) {
  const fields = change.type === "CREATE" || change.type === "UPDATE" ? change.data : undefined;
  const name = fields?.name;
  const location = fields?.location;
  const invalid = name !== undefined && (name.trim().length < 3 || name.length > 40)
    || fields?.displayNameQris !== undefined && !/^[A-Za-z0-9 .,-]{1,25}$/.test(fields.displayNameQris)
    || fields?.address !== undefined && (!fields.address.trim() || fields.address.length > 500)
    || location !== undefined && (!Number.isFinite(location.lat) || Math.abs(location.lat) > 90
      || !Number.isFinite(location.lng) || Math.abs(location.lng) > 180);
  if (invalid) outletFailure(422, "VALIDATION_ERROR", "Periksa nama, alamat, dan lokasi outlet.");
  if (name && mockOutletList().some((outlet) => outlet.id !== current?.id && outlet.name.toLowerCase() === name.toLowerCase())) {
    outletFailure(409, "OUTLET_NAME_ALREADY_USED", "Nama outlet sudah digunakan.");
  }
  if (change.type === "CREATE" && mockOutletDetails.size >= 10) outletFailure(409, "OUTLET_LIMIT_REACHED", "Maksimal 10 outlet.");
  if (change.type === "DEACTIVATE" && mockOutletList().filter((outlet) => outlet.status === "ACTIVE").length <= 1) {
    outletFailure(409, "LAST_ACTIVE_OUTLET", "Minimal satu outlet harus tetap aktif.");
  }
  if (change.type === "DEACTIVATE" && mockOutletHasPendingPayments(change.outletId)) {
    outletFailure(409, "OUTLET_HAS_PENDING_PAYMENTS", "Selesaikan transaksi yang menunggu pembayaran terlebih dahulu.");
  }
  if (change.type === "CREATE" || change.type === "CHANGE_ACCOUNT") {
    if (!SETTLEMENT_ACCOUNTS.some((account) => account.id === change.data.settlementAccountId && account.status === "ACTIVE")) {
      outletFailure(422, "BANK_ACCOUNT_NOT_OWNED", "Rekening tidak tersedia.");
    }
  }
}

function getPending(id: string) {
  return pending.get(id) ?? outletFailure(404, "OUTLET_CHANGE_NOT_FOUND", "Permintaan sudah berakhir. Minta OTP kembali.");
}
const expiry = () => new Date(Date.now() + 300_000).toISOString();

export const mockOutlets: OutletService = {
  list: async (status) => mockOutletList().filter((outlet) => !status || outlet.status === status)
    .map((outlet) => ({ ...outlet, cashierCount: mockCashiersAt(outlet.id).length })),
  detail: async (id) => {
    const outlet = getMockOutlet(id);
    const cashiers = mockCashiersAt(id);
    return { ...outlet, cashiers, cashierCount: cashiers.length };
  },
  async history(id, page) {
    getMockOutlet(id);
    const items = history.get(id) ?? [];
    return { data: items.slice((page - 1) * 20, page * 20), meta: { page, perPage: 20, total: items.length, totalPages: Math.ceil(items.length / 20) } };
  },
  async eligibleAccounts() {
    return SETTLEMENT_ACCOUNTS.filter((account) => account.status === "ACTIVE").map(({ id, accountNumberMasked, holderName }) => ({
      id, accountNumberMasked, holderName,
      usedByOutlets: mockOutletList().filter((outlet) => outlet.settlementAccount?.id === id).map(outletRef),
    }));
  },
  async request(request) {
    if (mockActor().role !== "OWNER") outletFailure(403, "FORBIDDEN", "Perubahan outlet hanya dapat diminta oleh pemilik.");
    const current = "outletId" in request ? getMockOutlet(request.outletId) : undefined;
    validate(request, current);
    const outletId = current?.id ?? null;
    for (const [id, change] of pending) if (change.response.outletId === outletId) pending.delete(id);
    const response = {
      changeId: `change-${++changeSequence}`, type: request.type, outletId,
      expiresAt: expiry(), emailMasked: "ri***@contoh.id",
      summary: `${{
        CREATE: "Tambah outlet", UPDATE: "Ubah data outlet", CHANGE_ACCOUNT: "Ganti rekening outlet",
        ACTIVATE: "Aktifkan outlet", DEACTIVATE: "Nonaktifkan outlet",
      }[request.type]} ${current?.name ?? (request.type === "CREATE" ? request.data.name : "")}`,
    };
    pending.set(response.changeId, { request, response, version: current?.version, attempts: 0 });
    return response;
  },
  async resend(id) {
    const change = getPending(id);
    if (Date.parse(change.response.expiresAt) <= Date.now()) {
      pending.delete(id);
      outletFailure(404, "OUTLET_CHANGE_NOT_FOUND", "Permintaan sudah kedaluwarsa. Minta OTP kembali.");
    }
    const key = change.response.outletId ?? "CREATE";
    const now = Date.now();
    const recent = (resends.get(key) ?? []).filter((at) => now - at < 900_000);
    if (recent.length >= 3) outletFailure(429, "OTP_RESEND_LIMIT", "Batas kirim ulang tercapai. Coba lagi nanti.");
    resends.set(key, [...recent, now]);
    change.response = { ...change.response, expiresAt: expiry() };
    return change.response;
  },
  async confirm(id, otp) {
    const change = getPending(id);
    if (Date.parse(change.response.expiresAt) <= Date.now()) {
      pending.delete(id);
      outletFailure(422, "OTP_EXPIRED", "Kode OTP sudah kedaluwarsa.");
    }
    if (otp !== "123456") {
      if (++change.attempts >= 5) pending.delete(id);
      outletFailure(422, "OTP_INVALID", change.attempts >= 5 ? "Batas percobaan tercapai. Minta OTP baru." : "Kode OTP salah.");
    }
    const request = change.request;
    const current = "outletId" in request ? getMockOutlet(request.outletId) : undefined;
    if (current?.version !== change.version) {
      pending.delete(id);
      outletFailure(409, "OUTLET_CHANGE_CONFLICT", "Data outlet berubah. Muat ulang dan coba lagi.");
    }
    validate(request, current);
    const now = new Date().toISOString();
    const cityName = (code: string) => code === "3174" ? "Jakarta Selatan" : code;
    let updated: OutletDetail;
    let before: Record<string, unknown> | null = null;
    let after: Record<string, unknown>;
    if (request.type === "CREATE") {
      const { settlementAccountId, ...fields } = request.data;
      const number = ++sequence;
      const nmid = `ID102603447${number.toString().padStart(4, "0")}`;
      updated = {
        ...fields, id: `o${number}`, code: `k7q2-${String(number).padStart(2, "0")}`, nmid, status: "ACTIVE",
        cityName: cityName(fields.cityCode), cityQrisLabel: cityName(fields.cityCode),
        isPrimary: false, cashierCount: 0, cashiers: [], createdAt: now, updatedAt: now, version: 1,
        qrString: `WONDR-MERCHANT-DEMO-STATIC:${nmid}`,
        settlementAccount: SETTLEMENT_ACCOUNTS.find((account) => account.id === settlementAccountId) ?? null,
      };
      after = { ...fields, settlementAccount: updated.settlementAccount };
    } else {
      const previous = getMockOutlet(request.outletId);
      updated = { ...previous, version: previous.version + 1, updatedAt: now };
      if (request.type === "UPDATE") {
        before = Object.fromEntries(Object.keys(request.data).map((key) => [key, previous[key as keyof OutletDetail]]));
        Object.assign(updated, request.data);
        updated.cityName = cityName(updated.cityCode);
        updated.cityQrisLabel = updated.cityName;
        updated.qrString = `WONDR-MERCHANT-DEMO-STATIC:${updated.nmid}:${updated.displayNameQris}:${updated.cityCode}`;
        after = request.data;
      } else if (request.type === "CHANGE_ACCOUNT") {
        const { settlementAccountId } = request.data;
        updated.settlementAccount = SETTLEMENT_ACCOUNTS.find((account) => account.id === settlementAccountId) ?? null;
        mockAccountChanges.set(previous.id, [...(mockAccountChanges.get(previous.id) ?? []), { at: Date.parse(now), before: previous.settlementAccount }]);
        before = { settlementAccount: previous.settlementAccount };
        after = { settlementAccount: updated.settlementAccount };
      } else {
        updated.status = request.type === "ACTIVATE" ? "ACTIVE" : "INACTIVE";
        before = { status: previous.status };
        after = { status: updated.status };
      }
    }
    mockOutletDetails.set(updated.id, updated);
    history.set(updated.id, [{
      id, changeType: request.type, before, after, actorName: "Pemilik", otpVerifiedAt: now, createdAt: now,
    }, ...(history.get(updated.id) ?? [])]);
    pending.delete(id);
    pushMockNotification({
      type: "OUTLET_CHANGED", title: "Outlet diperbarui",
      body: `Perubahan untuk ${updated.name} telah diterapkan.`, link: `/outlets/${updated.id}`,
    });
    return updated;
  },
  async cancel(id) {
    const change = getPending(id);
    pending.delete(id);
    if (Date.parse(change.response.expiresAt) <= Date.now()) outletFailure(404, "OUTLET_CHANGE_NOT_FOUND", "Permintaan sudah kedaluwarsa.");
  },
};
