import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

const key = "wondr-cashier-outlet-code";
export const outletCodePattern = /^[a-z0-9]{4}-[0-9]{2}$/;

export function readOutletCode() {
  try {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) ?? "";
    const file = new File(Paths.document, key);
    return file.exists ? file.textSync() : "";
  } catch {
    return "";
  }
}

export function rememberOutletCode(code: string) {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.setItem(key, code);
    } else {
      const file = new File(Paths.document, key);
      if (!file.exists) file.create();
      file.write(code);
    }
  } catch {
    // A storage failure must not prevent cashier login.
  }
}
