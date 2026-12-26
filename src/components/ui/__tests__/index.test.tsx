import * as barrel from "@/components/ui";

const ui: Record<string, unknown> = { ...barrel };

const expected = [
  "AppText", "BalanceToggle", "Button", "Icon", "Logo", "Badge", "Checkbox", "Divider", "EmptyState", "ErrorView", "Hero",
  "LoadingView", "Notice", "OptionCard", "PasswordRules", "SelectField", "PhonePrefix", "TextField", "Segmented",
  "FlatRow", "ScheduleStepper", "SummaryCard", "Keypad", "QrisFab", "Card", "Chip", "ChipRow", "InfoRow",
  "ListItem", "PagedFooter", "Stat", "Stepper", "SwipeToDelete", "BottomSheet", "SheetOption", "RangeCalendar", "InAppBannerHost",
  "Screen", "ScreenTitle", "FilterDropdown", "DialogHost", "confirmDialog",
];

describe("barrel components/ui", () => {
  it.each(expected)("mengekspor %s", (name) => {
    expect(ui[name]).toBeDefined();
  });

  it("tidak ada export undefined", () => {
    for (const [name, value] of Object.entries(ui)) expect([name, value === undefined]).toEqual([name, false]);
  });

  it("tidak ada export tak terduga di luar daftar", () => {
    expect(Object.keys(ui).sort()).toEqual([...expected].sort());
  });
});
