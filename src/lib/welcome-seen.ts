import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

// Device flag only: no account data. Lets the welcome slides show on the first launch alone.
const key = "wondr-welcome-seen";

export function readWelcomeSeen() {
  try {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) === "1";
    return new File(Paths.document, key).exists;
  } catch {
    return false;
  }
}

export function markWelcomeSeen() {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.setItem(key, "1");
    } else {
      const file = new File(Paths.document, key);
      if (!file.exists) file.create();
      file.write("1");
    }
  } catch {
    // A storage failure only means the slides show again next launch.
  }
}
