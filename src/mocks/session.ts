/** Who the mock backend thinks is calling. Real role checks happen on the server. */
export type MockActor = { id: string | null; role: "OWNER" | "CASHIER"; name: string; outletId?: string };

/** Pengganti ID pengguna pemilik, karena `MOCK_OWNER.id` kosong. */
export const MOCK_OWNER_USER_ID = "00000000-0000-4000-8000-000000000001";

export const MOCK_OWNER: MockActor = { id: null, role: "OWNER", name: "Rina Lestari" };

let actor: MockActor = MOCK_OWNER;

export const mockActor = () => actor;
export const setMockActor = (next: MockActor) => {
  actor = next;
};
