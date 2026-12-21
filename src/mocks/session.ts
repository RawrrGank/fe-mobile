/** Who the mock backend thinks is calling. Real role checks happen on the server. */
export type MockActor = { id: string | null; role: "OWNER" | "CASHIER"; name: string; outletId?: string };

export const MOCK_OWNER: MockActor = { id: null, role: "OWNER", name: "Rina Lestari" };

let actor: MockActor = MOCK_OWNER;

export const mockActor = () => actor;
export const setMockActor = (next: MockActor) => {
  actor = next;
};
