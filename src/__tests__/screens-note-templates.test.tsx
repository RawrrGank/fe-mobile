import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import NoteTemplates from "@/app/kasir/templates";
import { noteTemplates, watchNoteTemplates, type NoteTemplate } from "@/services/note-templates";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({ outletId: "o1", kind: "ORDER" }),
  };
});
jest.mock("@/services/note-templates", () => ({
  ...jest.requireActual("@/services/note-templates"),
  noteTemplatesAvailable: true,
  noteTemplates: { create: jest.fn() },
  watchNoteTemplates: jest.fn(),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const created = { id: "t1", text: "Takeaway" };
let push: (items: NoteTemplate[]) => void;

beforeEach(async () => {
  (watchNoteTemplates as jest.Mock).mockImplementation((_outlet, _kind, onItems) => {
    push = onItems;
    onItems([]);
    return () => undefined;
  });
  await useAuthStore.getState().login({ id: "u1", fullName: "A", email: "a@b.c", role: "OWNER" });
  await render(<SafeAreaProvider initialMetrics={metrics}><NoteTemplates /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
});

const add = async () => {
  await fireEvent.changeText(await screen.findByLabelText("Template baru"), created.text);
  await fireEvent.press(screen.getByText("Tambah"));
  await waitFor(() => expect(screen.getByText("0/20")).toBeTruthy()); // form dikosongkan setelah tersimpan
};

it("template baru tampil sekali walau listener Firestore mengirimnya sebelum create selesai", async () => {
  (noteTemplates.create as jest.Mock).mockImplementation(async () => {
    push([created]);
    return created;
  });
  await add();
  expect(screen.getAllByText("Takeaway")).toHaveLength(1);
});

it("tanpa kabar dari listener (mode demo) template baru tetap tampil", async () => {
  (noteTemplates.create as jest.Mock).mockResolvedValue(created);
  await add();
  expect(screen.getAllByText("Takeaway")).toHaveLength(1);
});
