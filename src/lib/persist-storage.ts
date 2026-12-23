import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage } from "zustand/middleware";

/** Penyimpanan persist Zustand untuk data biasa (non-sensitif). Data sensitif tidak boleh lewat sini. */
export const appStorage = createJSONStorage(() => AsyncStorage);
