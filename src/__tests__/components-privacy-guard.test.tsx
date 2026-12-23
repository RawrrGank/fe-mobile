import { act, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";

import { PrivacyGuard } from "@/components/privacy-guard";

jest.mock("react-native-screens", () => ({ FullWindowOverlay: ({ children }: { children: React.ReactNode }) => children }));

type Listener = (state?: string) => void;
const listeners: Record<string, Listener> = {};
const remove = jest.fn();
const hidden = { includeHiddenElements: true };

beforeEach(() => {
  for (const key of Object.keys(listeners)) delete listeners[key];
  remove.mockClear();
  jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
    listeners[type] = listener as Listener;
    return { remove } as never;
  });
});
afterEach(() => jest.restoreAllMocks());

it.each(["inactive", "background"])("menutup layar saat app %s dan membukanya lagi saat aktif", async (state) => {
  await render(<PrivacyGuard />);
  expect(screen.queryByTestId("privacy-cover", hidden)).toBeNull();

  await act(async () => listeners.change(state));
  expect(screen.getByTestId("privacy-cover", hidden)).toBeTruthy();

  await act(async () => listeners.change("active"));
  expect(screen.queryByTestId("privacy-cover", hidden)).toBeNull();
});

it("melepas listener saat dilepas", async () => {
  const view = await render(<PrivacyGuard />);
  await view.unmount();
  expect(remove).toHaveBeenCalled();
});
