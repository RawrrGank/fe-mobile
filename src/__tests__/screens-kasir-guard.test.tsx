import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { useSegments } from "expo-router";

import KasirLayout from "@/app/kasir/_layout";
import { usePos } from "@/store/pos-store";
import { useAuthStore } from "@/store/session-store";

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return {
    useSegments: jest.fn(),
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
    Stack: () => <Text>stack</Text>,
  };
});

const segments = useSegments as jest.Mock;
const open = async (path: string[], active: boolean) => {
  segments.mockReturnValue(path);
  useAuthStore.setState({ user: { fullName: "Budi", email: "b@x.id", role: "OWNER" } });
  usePos.setState({ active });
  await render(<><KasirLayout /><Text /></>);
};

describe("guard Mode Kasir untuk pemilik tanpa POS", () => {
  it.each([[["kasir"]], [["kasir", "profile"]], [["qris-cpm"]]])("membuka %j", async (path) => {
    await open(path, false);
    expect(screen.getByText("stack")).toBeTruthy();
  });

  it.each(["checkout", "history", "templates", "order"])("mengalihkan kasir/%s ke /pos", async (route) => {
    await open(["kasir", route], false);
    expect(screen.getByText("redirect:/pos")).toBeTruthy();
  });

  it("POS aktif membuka semua route", async () => {
    await open(["kasir", "checkout"], true);
    expect(screen.getByText("stack")).toBeTruthy();
  });
});
