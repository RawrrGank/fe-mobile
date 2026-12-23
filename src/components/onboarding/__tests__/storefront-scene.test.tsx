import { render, screen } from "@testing-library/react-native";
import { sceneField, StorefrontScene, type SceneTone } from "../storefront-scene";

describe("StorefrontScene", () => {
  it.each(["waiting", "revision", "rejected"] as SceneTone[])("merender tone %s tanpa error", async (tone) => {
    await render(<StorefrontScene tone={tone} sign="Warung" />);
    expect(screen.toJSON()).not.toBeNull();
  });

  it("setiap tone punya warna latar", () => {
    expect(Object.keys(sceneField).sort()).toEqual(["rejected", "revision", "waiting"]);
    expect(Object.values(sceneField).every(Boolean)).toBe(true);
  });
});
