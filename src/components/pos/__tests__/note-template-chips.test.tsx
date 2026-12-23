import { router } from "expo-router";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { noteTemplates } from "@/services/note-templates";
import { NoteTemplateChips } from "../note-template-chips";

jest.mock("expo-router", () => {
  const { useEffect } = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock("@/services/note-templates", () => {
  const list = jest.fn();
  return {
    noteTemplatesAvailable: true,
    noteTemplates: { list },
    watchNoteTemplates: (outlet: string, kind: string, onItems: (items: unknown) => void, onError: (error: unknown) => void) => {
      let subscribed = true;
      void Promise.resolve(list(outlet, kind)).then(
        (items) => { if (subscribed) onItems(items); },
        (error) => { if (subscribed) onError(error); },
      );
      return () => { subscribed = false; };
    },
  };
});

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const list = noteTemplates.list as jest.Mock;
const tpl = (id: string, text: string) => ({ id, text });

const setup = async (props: Partial<Parameters<typeof NoteTemplateChips>[0]> = {}) => {
  const onChange = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <NoteTemplateChips kind="ITEM" outletId="o1" note="" maxLength={30} onChange={onChange} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onChange };
};

describe("NoteTemplateChips", () => {
  beforeEach(() => {
    list.mockReset();
    (router.push as jest.Mock).mockClear();
  });

  it("tanpa outlet tidak merender apa pun", async () => {
    await setup({ outletId: undefined });
    expect(screen.queryByText("Catatan cepat")).toBeNull();
    expect(screen.queryByText("Kelola")).toBeNull();
    expect(list).not.toHaveBeenCalled();
  });

  it("menampilkan template dan judul sesuai jenis catatan", async () => {
    list.mockResolvedValue([tpl("1", "Tanpa gula"), tpl("2", "Es sedikit")]);
    await setup();
    expect(await screen.findByText("Tanpa gula")).toBeTruthy();
    expect(screen.getByText("Es sedikit")).toBeTruthy();
    expect(screen.getByText("Catatan cepat")).toBeTruthy();
    expect(list).toHaveBeenCalledWith("o1", "ITEM");
  });

  it("jenis ORDER memakai judul Jenis pesanan", async () => {
    list.mockResolvedValue([tpl("1", "Bungkus")]);
    await setup({ kind: "ORDER" });
    expect(await screen.findByText("Bungkus")).toBeTruthy();
    expect(screen.getByText("Jenis pesanan")).toBeTruthy();
  });

  it("mengetuk template menambahkannya dengan pemisah koma", async () => {
    list.mockResolvedValue([tpl("1", "Tanpa gula"), tpl("2", "Es sedikit")]);
    const { onChange } = await setup({ note: "Tanpa gula" });
    await fireEvent.press(await screen.findByText("Es sedikit"));
    expect(onChange).toHaveBeenCalledWith("Tanpa gula, Es sedikit");
  });

  it("mengetuk template yang sudah dipilih melepasnya", async () => {
    list.mockResolvedValue([tpl("1", "Tanpa gula"), tpl("2", "Es sedikit")]);
    const { onChange } = await setup({ note: "Tanpa gula, Es sedikit" });
    await fireEvent.press(await screen.findByText("Tanpa gula"));
    expect(onChange).toHaveBeenCalledWith("Es sedikit");
  });

  it("tidak menambah template jika melebihi maxLength", async () => {
    list.mockResolvedValue([tpl("1", "Extra panjang sekali")]);
    const { onChange } = await setup({ note: "Catatan sudah panjang", maxLength: 25 });
    await fireEvent.press(await screen.findByText("Extra panjang sekali"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("daftar kosong menawarkan Tambah template catatan yang membuka layar kelola", async () => {
    list.mockResolvedValue([]);
    await setup();
    await fireEvent.press(await screen.findByText("Tambah template catatan"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/kasir/templates", params: { outletId: "o1", kind: "ITEM" } });
  });

  it("tombol Kelola membuka layar template", async () => {
    list.mockResolvedValue([tpl("1", "A")]);
    await setup();
    await fireEvent.press(await screen.findByTestId("btn-note-templates-ITEM"));
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("error menampilkan pesan dan Coba lagi memuat ulang", async () => {
    list.mockRejectedValueOnce(new Error("Jaringan putus"));
    await setup();
    const retry = await screen.findByText("Jaringan putus Coba lagi");
    list.mockResolvedValue([tpl("1", "Pulih")]);
    await fireEvent.press(retry);
    expect(await screen.findByText("Pulih")).toBeTruthy();
  });
});
