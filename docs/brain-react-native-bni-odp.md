# 🧠 BRAIN — Mobile Development: React Native (Hacktiv8 × BNI IT ODP)

> Sumber: 8 deck PDF "Sesi 49–56" (261 slide). Di dalam deck, penomorannya **Sesi 1–8**: 4 hari, 28 jam, 3,5 jam per sesi.
> Studi kasus benang merah: **wondr Mini**, aplikasi mobile banking sintetis (terinspirasi wondr by BNI). Target akhir: Mobile MVP yang tersambung ke Backend ALP.
> `[hlm. N]` = halaman PDF deck terkait. Klaim regulasi, Google Play, dan versi library ditulis **sesuai slide**, tidak diverifikasi ulang.

## Cara pakai file ini (untuk AI / pembaca)
- Jawab pertanyaan materi berdasarkan isi file ini, dan sebut sesi/halaman sumbernya.
- Jika sesuatu tidak ada di sini, katakan tidak ada di materi.
- Cek bagian **"Catatan inkonsistensi"** di akhir sebelum menyalin kode.

## Indeks
| Deck | Sesi | Topik | Hari |
|---|---|---|---|
| 49 | 1 | Setup, Core Components, AppState | 1 |
| 50 | 2 | Styling, Flexbox, FlatList, Layar Utama | 1 |
| 51 | 3 | Mobile Hooks, Gesture Handler, React Navigation v7 | 2 |
| 52 | 4 | Zustand + Immer, TanStack Query v5, Auth, SecureStore | 2 |
| 53 | 5 | Maps, GPS, UU PDP | 3 |
| 54 | 6 | Firebase / Firestore CRUD real-time | 3 |
| 55 | 7 | Debugging, jest-expo, EAS Build, Google Play | 4 |
| 56 | 8 | Mini Project, Integrasi Backend ALP, Demo | 4 |

---

## A. Aturan emas lintas sesi (ringkasan cepat)
1. **100% data sintetis.** Dilarang data nasabah asli, NIK, PIN, no. rekening, saldo real, atau kredensial BNI (POJK 11/2022, SEOJK 29/2022, UU PDP 27/2022).
2. Pasang paket native dengan `npx expo install`, bukan `npm install`.
3. Semua teks wajib di dalam `<Text>`. Pakai kondisi boolean eksplisit (`count > 0 &&`).
4. Flexbox default `column`, angka tanpa satuan (dp), tidak ada CSS cascade.
5. Jangan nest `FlatList` vertikal di dalam `ScrollView` vertikal; pakai `ListHeaderComponent`.
6. Root: `GestureHandlerRootView` → `SafeAreaProvider` → `NavigationContainer` (hanya satu).
7. Refresh data saat kembali ke layar: `useFocusEffect` + `useCallback`, bukan `useEffect([])`.
8. Client state → Zustand. Data dari API (server state) → TanStack Query.
9. Token JWT **hanya** di `expo-secure-store` (< 2 KB). Logout/401 → `clearSession()` **dan** `queryClient.clear()`.
10. Di HP, `localhost` = HP itu sendiri. Pakai `10.0.2.2` (emulator), IP LAN, `adb reverse`, atau tunnel.
11. GPS: jelaskan manfaat dulu, minta **foreground** saja, sediakan fallback saat ditolak.
12. Setiap listener wajib cleanup (`sub.remove()`, `unsubscribe()`).
13. Keamanan Firestore ada di **Security Rules**, bukan di apiKey.
14. `.apk` untuk QA/demo, `.aab` untuk Google Play.

## B. Perintah penting
```bash
node -v ; npm -v ; git --version                     # Node 22+ LTS
npx create-expo-app@latest wondr-mini --template blank
cd wondr-mini
npx expo install react-native-safe-area-context
npx expo start              # a = Android emulator, r = reload, j = DevTools
npx expo start --tunnel     # jika LAN diblokir
npx expo start -c           # bersihkan cache (wajib setelah ubah .env)
npx expo-doctor             # cek kesehatan dependensi/config

# Sesi 3
npx expo install react-native-gesture-handler react-native-reanimated react-native-worklets
npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npx expo install react-native-screens react-native-safe-area-context
# Sesi 4
npm install zustand immer @tanstack/react-query
npx expo install expo-secure-store @react-native-community/netinfo
# Sesi 5 / 6
npx expo install expo-location react-native-webview react-native-maps
npm install firebase
# Sesi 7
npx expo install jest-expo jest
npm install -D @testing-library/react-native@^14 test-renderer@^1.3
npm i -g eas-cli ; eas login ; eas build:configure
eas build --platform android --profile preview
# Jaringan USB Android
adb devices
adb reverse tcp:8081 tcp:8081    # Metro
adb reverse tcp:3001 tcp:3001    # Mock API (Sesi 4)
adb reverse tcp:8080 tcp:8080    # Backend ALP (Sesi 8)
adb logcat *:E                   # crash native
```

---

# SESI 1 (Deck 49): Setup & Components

**Target [hlm. 4]:** siapkan Node, VS Code, Expo CLI, Expo Go; kuasai primitif native (View, Text, Pressable, TextInput); tangani lifecycle React (useEffect) dan OS (AppState). wondr Mini = aplikasi pendamping ritel & Agen46, melanjutkan ES6/Props/Hooks dari BNIdirect Lite (web).
**Sikap belajar:** jalankan kode langsung di HP/emulator; baca RedBox/LogBox dengan tenang; error setup hari pertama itu wajar.

## Dari Expo Snack ke proyek lokal [hlm. 5]
| Expo Snack (ReactJS Sesi 11) | Proyek lokal Expo |
|---|---|
| 1 file App.js di browser, coba cepat | Folder modular di VS Code + Git squad |
| Terbatas untuk API lokal, Maps, Firestore, Git | Bisa REST API Backend ALP + Firestore |
| Tidak bisa build .apk/.aab | DevTools, jest-expo, navigasi penuh, build via EAS |

Transfer skill ±80% sama: komponen fungsi, props, useState, useEffect, async/await, `formatIDR()`.

## Arsitektur modern [hlm. 7]
New Architecture (RN 0.86–0.88): Bridge JSON lama sudah dihapus; di Expo SDK 57/58 wajib aktif permanen. **Bukan WebView**: `<View>`/`<Text>` menjadi widget asli OS; satu codebase Android & iOS.
1. **Kode Anda:** JS / React 19 (komponen, hooks, Zustand, TanStack Query, services).
2. **Expo SDK 57/58:** expo-secure-store, expo-location, config plugins, Expo Go, EAS Build.
3. **New Architecture:** JSI (C++) + Fabric Renderer + TurboModules: panggilan sinkron ke native, 60–120fps.
4. **Native OS:** android.view.View / UIView, TextView / UILabel, keyboard, biometrik, GPS.

## Expo vs Bare CLI [hlm. 8]
- **Expo (dipakai di kelas, direkomendasikan resmi):** `create-expo-app` tanpa setup Gradle/Xcode; preview via scan QR Expo Go; modul native cocok versi SDK; bisa naik ke Development Build / EAS Build.
- **Bare CLI:** wajib Android Studio, Gradle, JDK, Xcode; setup bisa 2–4 jam di laptop korporat; cocok untuk tim senior dengan SDK C++/Kotlin/Swift internal. JSX-nya sama.

## Environment [hlm. 9]
- Laptop: Node.js 22+ LTS, VS Code, Prettier, ES7+ React Snippets.
- HP: Expo Go (versi cocok dengan SDK kelas).
- Cadangan: Android Emulator (API 35/36), USB (`adb reverse`), atau `--tunnel`.

**Aturan emas Expo [hlm. 10]:** selalu `npx expo install <paket>` agar versi cocok dengan SDK & New Architecture.

## Anatomi proyek [hlm. 11]
- `App.js` / `index.js`: entry point, membungkus SafeAreaProvider & Navigator, Fast Refresh.
- `app.json` / `package.json`: nama, slug, ikon, splash, Android package ID, permissions, dependensi, skrip.
- `src/` (screens, components, services, theme, utils): pemisahan UI, API, utilitas Rupiah.
- `assets/` (icon.png, splash-icon.png, adaptive-icon.png), dimuat via `require('./assets/...')`.
- Beda dari Vite: tidak ada index.html; bundler = Metro; folder android/ios tidak ada sampai prebuild.

## Metro & Fast Refresh [hlm. 12]
Ctrl+S → Metro (port 8081) mengompilasi bundle (< 300ms) → kirim via LAN / USB / Tunnel → Fast Refresh tanpa kehilangan useState. Error muncul di LogBox & terminal. Layar "nyangkut" setelah pasang paket → `npx expo start -c`.

## Pemetaan HTML → React Native [hlm. 14]
| Web | React Native | Aturan |
|---|---|---|
| div / section | `View`, `SafeAreaView` | Flexbox default column; SafeAreaView dari `react-native-safe-area-context` |
| p / span / h1 | `Text` | Wajib membungkus semua teks; `numberOfLines={1}` untuk elipsis |
| button / a | `Pressable` | `onPress`, state `pressed`; area sentuh min 48×48dp |
| input | `TextInput` | `onChangeText` terima string langsung; `keyboardType="numeric"`, `secureTextEntry` |
| img, spinner | `Image`, `ActivityIndicator` | Gambar remote wajib width & height |

## Safe Area & StatusBar [hlm. 15]
`SafeAreaProvider` cukup sekali di root; `SafeAreaView` menambah padding atas/bawah (notch, Dynamic Island, gesture bar); `StatusBar` `dark-content` di layar terang, `light-content` di navy.
```jsx
import { StatusBar, View, Text, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
        <View style={styles.header}>
          <Text style={styles.brand}>wondr Mini · BNI IT ODP</Text>
          <Text style={styles.greeting}>Selamat pagi, Raka Pratama</Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFC", paddingHorizontal: 20 },
  header: { paddingVertical: 16 },
  brand: { fontSize: 12, fontWeight: "700", color: "#006885" },
  greeting: { fontSize: 20, fontWeight: "800", color: "#1d3d70" },
});
```

## Pressable, TextInput, ActivityIndicator [hlm. 16]
Controlled input `value` + `onChangeText`; `Pressable` pakai `onPress` dan `disabled={loading}` untuk cegah klik ganda; `style` bisa berupa fungsi `({ pressed })`.
```jsx
// components/QuickPinCheck.jsx
import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator } from "react-native";

export function QuickNoteBox() {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 600);
  };

  return (
    <View style={{ gap: 10 }}>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Catatan transfer (mis. Bayar Kopi)"
        style={{ borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 10, padding: 12 }}
      />
      <Pressable
        onPress={handleSave}
        disabled={saving || !note.trim()}
        style={({ pressed }) => ({
          backgroundColor: "#006885", padding: 14, borderRadius: 10,
          alignItems: "center", opacity: pressed ? 0.8 : 1,
        })}
      >
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "700" }}>Simpan</Text>}
      </Pressable>
    </View>
  );
} // penutup dilengkapi (terpotong di slide)
```

## Lifecycle komponen + AppState [hlm. 18–19]
| Fase | Penjelasan |
|---|---|
| Mount | `useEffect(..., [])` untuk setup & listener |
| Active | `AppState === 'active'`, nasabah berinteraksi |
| Inactive / Background | Tombol Home / pindah app → sembunyikan saldo |
| Unmount | Cleanup useEffect menghapus listener |

`active` = di depan layar; `background` = pindah app / layar terkunci; `inactive` (khusus iOS) = transisi (App Switcher, Control Center, telepon). Manfaat di bank: saldo tak terlihat di thumbnail, kunci sesi otomatis, cegah memory leak.
```js
// hooks/usePrivacyMask.js
import { useEffect, useState } from "react";
import { AppState } from "react-native";

export function usePrivacyGuard() {
  const [appStatus, setAppStatus] = useState(AppState.currentState);
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      setAppStatus(nextState);
      // Otomatis sembunyikan saldo jika aplikasi ke background/inactive
      if (nextState !== "active") {
        setIsBalanceVisible(false);
      }
    });
    // WAJIB cleanup listener saat komponen unmount!
    return () => subscription.remove();
  }, []);

  return { appStatus, isBalanceVisible, setIsBalanceVisible };
}
```

## Studi kasus: auto-hide saldo wondr [hlm. 20]
Masalah: nasabah di KRL/kafe pindah ke WhatsApp; App Switcher bisa menampilkan saldo. Solusi: listener AppState → `Rp ••••••••`. Hasil: 0 detik keterlambatan masking; privasi (confidentiality) cukup dengan ±10 baris hook + cleanup.

## 6 error klasik hari pertama [hlm. 22]
| Error | Solusi |
|---|---|
| Text strings outside `<Text>` | Bungkus semua string di `<Text>` |
| QR Expo Go timeout | Beda Wi-Fi / AP Isolation → `--tunnel` atau `adb reverse` |
| Unable to resolve module | Cek ejaan path, `npx expo install`, restart `-c` |
| Gambar remote tidak muncul (0×0) | Beri width & height |
| SDK version mismatch | Perbarui Expo Go / `npx expo-doctor` |
| Keyboard menutupi input | `KeyboardAvoidingView` (Sesi 2) |

## Anti-pattern teks [hlm. 23]
```jsx
// ❌ CRASH
<View>
  Saldo Rekening: Rp 12.500.000
  {count && <View />}                {/* crash jika count === 0 */}
  <button onClick={() => {}}>Sembunyikan</button>
</View>
// ✅ VALID
<View>
  <Text>Saldo Rekening: Rp 12.500.000</Text>
  {count > 0 && <Text>{count} transaksi hari ini</Text>}
  <Pressable onPress={onToggle}><Text>Sembunyikan Saldo</Text></Pressable>
</View>
```

## Best practice [hlm. 24]
✅ `npx expo install`; SafeAreaProvider + SafeAreaView; 100% teks di `<Text>`; cleanup listener/timer; uji di HP fisik.
❌ Tag HTML; `onClick` / `e.target.value`; Image remote tanpa ukuran; mengabaikan warning; data nasabah asli di kode.

## Lab 1 (55 menit) [hlm. 26–27]
Target: aplikasi jalan di perangkat, tombol Toggle Saldo, saldo tertutup saat di-minimize.
1. Buat `wondr-mini`, instal safe-area-context.
2. Layar sambutan + kartu saldo (TAPLUS BNI, format Rupiah).
3. `Pressable` toggle `Rp 15.750.000` ↔ `Rp ••••••••` dengan efek tekan.
4. `AppState.addEventListener` + cleanup.
```jsx
// wondr-mini/App.js (blueprint)
import { useEffect, useState } from "react";
import { AppState, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const formatIDR = (n) => "Rp " + n.toLocaleString("id-ID");

export default function App() {
  const [showBalance, setShowBalance] = useState(true);
  const [appState, setAppState] = useState(AppState.currentState);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      setAppState(next);
      if (next !== "active") setShowBalance(false);
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.root}>
        <StatusBar barStyle="dark-content" />
        <Text style={s.title}>wondr Mini · IT ODP Bank BNI</Text>
        <View style={s.card}>
          <Text style={s.label}>TAPLUS MUDA (SINTETIS)</Text>
          <Text style={s.bal}>{showBalance ? formatIDR(15750000) : "Rp ••••••••"}</Text>
          <Pressable onPress={() => setShowBalance((v) => !v)} style={s.btn}>
            <Text style={s.btnTxt}>{showBalance ? "Sembunyikan" : "Tampilkan"} Saldo</Text>
          </Pressable>
        </View>
        <Text style={s.meta}>Status OS Saat Ini: {appState}</Text>
      </SafeAreaView>
      {/* sisa file (penutup & StyleSheet `s`) terpotong di slide; ada di repo kelas */}
```

## Kuis Sesi 1 [hlm. 28–31]
1. **Kenapa `npx expo install`?** → Otomatis memilih versi paket yang cocok dengan Expo SDK & React Native proyek (paket berisi kode native).
2. **Status AppState saat Home → WhatsApp?** → `background` (atau `inactive` saat transisi App Switcher iOS).

## Referensi Sesi 1 [hlm. 32]
- https://reactnative.dev/docs/components-and-apis
- https://docs.expo.dev/ · https://docs.expo.dev/develop/user-interface/safe-areas/
- https://docs.expo.dev/tutorial/introduction/
- https://www.bni.co.id/ · https://www.ojk.go.id/

---

# SESI 2 (Deck 50): Styling, Layout & Layar Utama

## Ergonomi mobile [hlm. 4]
Touch target **48×48dp** (Android 48dp, iOS 44pt); flex default **column** (portrait first); margin tepi **16–20dp**; scroll **60fps** (FlatList). Layar bank harus terbaca dalam 2 detik, aman salah sentuh, tidak terpotong di HP kecil.

## CSS Web vs StyleSheet [hlm. 6]
camelCase, tanpa `px`/`rem`, `fontWeight` berupa string, warna teks langsung di `<Text>`. Definisikan `StyleSheet.create()` di luar komponen.
```js
import { StyleSheet } from "react-native";
export const styles = StyleSheet.create({
  card: { backgroundColor: "#006885", borderRadius: 16, padding: 20, marginBottom: 16 }, // color di View TIDAK turun ke Text
  amount: { fontSize: 28, fontWeight: "800", color: "#ffffff" },
});
```

## 4 aturan inti [hlm. 7]
1. Column-first: tulis `flexDirection: 'row'` eksplisit untuk menyusun ke samping.
2. Unitless: `padding: 16` = dp, proporsional di semua kerapatan layar.
3. No cascade: `color`/`fontSize` wajib di `<Text>` (hanya Text di dalam Text yang mewarisi).
4. Style array: `style={[s.btn, active && s.on]}`, yang kanan menimpa.

## justifyContent vs alignItems [hlm. 8]
`justifyContent` = main axis (ikut flexDirection); `alignItems` = cross axis (tegak lurus).
- column: justify = atas↔bawah, align = kiri↔kanan.
- row: justify = kiri↔kanan, align = atas↔bawah.
- Pola baris mutasi: `row` + `space-between` + `center`.
- `gap: 12` untuk jarak antar anak. Jika View tingginya 0 padahal `flex: 1`, cek apakah induknya juga `flex: 1`.

## flex: 1, gap, nested row/column [hlm. 9]
`flex: 1` di layar induk mengisi tinggi; `flex: 1` pada anak sebaris membagi lebar rata; `minHeight: 64` > standar 48dp.
```jsx
// components/QuickActionRow.jsx
import { Pressable, StyleSheet, Text, View } from "react-native";
const ACTIONS = ["Transfer", "QRIS", "Agen46", "Top-Up"];

export function QuickActionRow({ onSelect }) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((label) => (
        <Pressable key={label} onPress={() => onSelect(label)} style={styles.item}>
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, marginVertical: 14 },
  item: {
    flex: 1, minHeight: 64, borderRadius: 14, backgroundColor: "#FFF8F0",
    borderWidth: 1, borderColor: "#f06634", justifyContent: "center", alignItems: "center",
  },
  label: { fontSize: 12, fontWeight: "700", color: "#1d3d70" },
});
```

## Token tema [hlm. 10]
Satu sumber kebenaran warna & spasi; mudah audit kontras; fondasi dark mode.
```js
// src/theme/colors.js
export const COLORS = {
  bniTeal: "#006885", bniTealDark: "#004f66", bniOrange: "#f15a22", navy: "#1d3d70",
  accent: "#f06634", cream: "#FFF8F0", background: "#F8FAFC", surface: "#FFFFFF",
  border: "#E2E8F0", textPrimary: "#0F172A", textSecondary: "#475569",
  success: "#16A34A", danger: "#DC2626",
};
export const SPACING = { xs: 4, sm: 8, md: 16, lg: 20, xl: 24 };
```

## NativeWind [hlm. 11]
Kelas memakai `StyleSheet.create()` (bawaan, tanpa setup Babel/Metro, error jelas, dipakai semua dokumentasi library). NativeWind = utility class Tailwind di RN, populer di tim produksi, dikompilasi jadi objek StyleSheet; boleh dieksplorasi setelah fondasi kuat.

## Android vs iOS [hlm. 13]
| Android (Material) | iOS (HIG) |
|---|---|
| `elevation` (shadowOffset diabaikan) | `shadowColor/Offset/Opacity/Radius` |
| `android_ripple={{ color }}` | Dynamic Island/Notch, Home Indicator |
| Keyboard sering auto-resize (tetap uji) | Perlu `KeyboardAvoidingView behavior="padding"` |
| Tombol Back sistem | Gestur geser dari tepi kiri |

## Platform.select [hlm. 14]
```js
// src/theme/shadows.js
import { Platform } from "react-native";
export const cardShadow = Platform.select({
  ios: { shadowColor: "#0F172A", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8 },
  android: { elevation: 4 },
  default: {},
});
export const isIOS = Platform.OS === "ios";
export const headerPaddingTop = Platform.select({ ios: 8, android: 14 });
```

## Responsif & keyboard [hlm. 15]
Lebar HP 360–430dp+, jangan hardcode. `useWindowDimensions()` reaktif (rotasi/split screen, lebih baik dari `Dimensions.get()`); `useSafeAreaInsets()` untuk footer/floating button.
```jsx
// components/PromoBannerCard.jsx
import { KeyboardAvoidingView, Platform, Text, View, useWindowDimensions } from "react-native";
import { COLORS } from "../theme/colors";

export function PromoBanner({ title, desc }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 64, 340);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ width: cardWidth, backgroundColor: COLORS.navy, borderRadius: 16, padding: 16, marginRight: 12 }}>
        <Text style={{ color: COLORS.accent, fontWeight: "800", fontSize: 12 }}>PROMO WONDR</Text>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15, marginTop: 4 }}>{title}</Text>
        <Text style={{ color: "#cbd5e1", fontSize: 12, marginTop: 4 }}>{desc}</Text>
      </View>
    </KeyboardAvoidingView>
  );
}
```

## Atomic Design [hlm. 18]
- `src/screens/HomeScreen.jsx`: data, state, FlatList utama.
- `src/components/molecules/` (BalanceCard, QuickActionGrid, TransactionItem): stateless, props satu arah, mudah diuji.
- `src/components/atoms/` (StatusBadge, CurrencyText, SectionHeader).
- `src/theme/`, `src/utils/formatIDR.js`.
Aturan: 1 komponen 1 tanggung jawab; jangan 300 baris di App.js; data turun (props), aksi naik (callback).

## BalanceCard [hlm. 19]
Tidak tahu AppState; hanya menerima `visible` & `onToggle`. No. rekening dimasking `****-8821` (data minimization).
```jsx
// src/components/molecules/BalanceCard.jsx
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/colors";
import { cardShadow } from "../../theme/shadows";
import { formatIDR } from "../../utils/formatIDR";

export function BalanceCard({ accountName, maskedNo, balance, visible, onToggle }) {
  return (
    <View style={[styles.card, cardShadow]}>
      <View style={styles.topRow}>
        <Text style={styles.accName}>{accountName} · {maskedNo}</Text>
        <Pressable onPress={onToggle} style={styles.pill}>
          <Text style={styles.pillText}>{visible ? "Sembunyikan" : "Tampilkan"}</Text>
        </Pressable>
      </View>
      <Text style={styles.amount}>{visible ? formatIDR(balance) : "Rp ••••••••"}</Text>
      <Text style={styles.hint}>Saldo Aktif (Data Sintetis IT ODP)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.bniTeal, borderRadius: 18, padding: 20 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  accName: { color: "#E0F2FE", fontSize: 12, fontWeight: "600" },
  pill: { backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pillText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  amount: { color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 12 },
  hint: { color: "#BAE6FD", fontSize: 11, marginTop: 6 },
});
```

## TransactionItem [hlm. 20]
`flex: 1` di kolom kiri + `numberOfLines={1}` menjaga nominal tidak terdorong; +Rp hijau, −Rp merah; dibungkus Pressable untuk navigasi di Sesi 3.
```jsx
// src/components/molecules/TransactionItem.jsx
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../theme/colors";
import { formatIDR } from "../../utils/formatIDR";

export function TransactionItem({ item, onPress }) {
  const isIncome = item.amount > 0;
  return (
    <Pressable onPress={() => onPress?.(item)} style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.merchant} numberOfLines={1}>{item.merchant}</Text>
        <Text style={styles.meta}>{item.channel} · {item.date}</Text>
      </View>
      <Text style={[styles.amount, { color: isIncome ? COLORS.success : COLORS.danger }]}>
        {isIncome ? "+" : "-"}{formatIDR(Math.abs(item.amount))}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, backgroundColor: "#fff", borderRadius: 12 },
  left: { flex: 1, marginRight: 12 },
  merchant: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  amount: { fontSize: 14, fontWeight: "800" },
});
```

## FlatList vs .map() di ScrollView [hlm. 21]
`.map()` di ScrollView merender semua item sekaligus (boros RAM). FlatList vertikal di dalam ScrollView memicu warning "VirtualizedLists should never be nested...".
```jsx
<FlatList
  data={transactions}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => <TransactionItem item={item} />}
  ListHeaderComponent={<View><BalanceCard /><QuickActionRow /></View>}
  ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
  ListEmptyComponent={<Text>Belum ada transaksi.</Text>}
/>
```

## HomeScreen utuh [hlm. 22]
ScrollView **horizontal** boleh ada di `ListHeaderComponent` (arah scroll berbeda).
```jsx
// src/screens/HomeScreen.jsx
import { useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";
import { BalanceCard } from "../components/molecules/BalanceCard";
import { QuickActionRow } from "../components/molecules/QuickActionRow";
import { TransactionItem } from "../components/molecules/TransactionItem";
import { MOCK_PROMOS, MOCK_TRANSACTIONS } from "../data/mockBanking";

export function HomeScreen() {
  const [visible, setVisible] = useState(true);
  const [lastAction, setLastAction] = useState("Pilih menu cepat di atas");

  const renderHeader = () => (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.greet}>Halo, Raka Pratama</Text>
      <BalanceCard accountName="TAPLUS BNI" maskedNo="****-8821" balance={15750000} visible={visible} onToggle={() => setVisible((v) => !v)} />
      <QuickActionRow onSelect={(act) => setLastAction(`Menu: ${act}`)} />
      <Text style={s.statusNote}>{lastAction}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {MOCK_PROMOS.map((p) => <View key={p.id} style={s.promo}><Text style={s.promoTitle}>{p.title}</Text></View>)}
      </ScrollView>
      <Text style={s.sectionTitle}>Mutasi Terakhir</Text>
    </View>
  );

  return (
    <FlatList
      data={MOCK_TRANSACTIONS}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <TransactionItem item={item} />}
      ListHeaderComponent={renderHeader}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      contentContainerStyle={s.listContent}
      // sisa file (penutup & StyleSheet `s`) terpotong di slide
```

## Studi kasus: layar utama wondr [hlm. 23]
Pilar Transaksi · Insight · Growth. Above the fold: sapaan, kartu saldo, 4 aksi cepat. Promo horizontal + FlatList. Akses fitur tersering **< 2 ketuk**. Kontras putih di teal #006885 = 6,33:1 (AA).

## Best practice [hlm. 24]
✅ StyleSheet + theme; `flex: 1`, `gap`, `useWindowDimensions`; `numberOfLines` + `flex: 1`; FlatList + ListHeaderComponent; target 48dp.
❌ FlatList di ScrollView vertikal; lebar fixed; warna teks di View; elevation tanpa shadow iOS (atau sebaliknya); TextInput tanpa KeyboardAvoidingView.

## Lab 2 (55 menit) [hlm. 26] + Checklist [hlm. 27]
1. Buat `colors.js`, `shadows.js`, `formatIDR.js`, pisahkan molecules & HomeScreen.
2. BalanceCard teal + toggle + AppState guard + 4 tombol (Transfer, QRIS, Agen46, Top-Up) ≥ 48dp.
3. Carousel promo horizontal adaptif (`useWindowDimensions`).
4. FlatList ≥ 15 transaksi sintetis (QRIS, BI-FAST, VA, Agen46) + Header/Separator/Empty + warna masuk/keluar.

| Struktur & Flexbox (50%) | % | Performa & Interaksi (50%) | % |
|---|---|---|---|
| Folder modular | 15 | 15+ mutasi FlatList, 0 warning nested | 20 |
| Kartu + 4 tombol tidak terpotong | 15 | Carousel mulus & responsif | 10 |
| Shadow Android & iOS | 10 | Elipsis teks panjang | 10 |
| SafeAreaView | 10 | Toggle & auto-hide Sesi 1 jalan | 10 |

## Kuis Sesi 2 [hlm. 28–31]
1. **`color` di View tidak mengubah Text?** → RN tidak menerapkan CSS inheritance dari View ke Text.
2. **Kartu saldo + 100 mutasi tanpa warning?** → Satu FlatList sebagai root, header di `ListHeaderComponent`.

## Referensi Sesi 2 [hlm. 32]
- https://reactnative.dev/docs/flexbox · /docs/platform-specific-code · /docs/flatlist · /docs/usewindowdimensions
- https://www.nativewind.dev/ · https://m3.material.io/foundations/layout/applying-layout

---

# SESI 3 (Deck 51): Hooks, Gestures & Navigation

## Dari 1 layar ke multi-layar [hlm. 4]
4 tab (Beranda, Mutasi, Lokasi, Profil); Detail via `route.params`; Transfer sebagai Modal dengan Slide-to-Confirm; Back Android & swipe-back iOS alami. Pola standar: **Tab + Stack + Modal**.

## 4 hook mobile [hlm. 6]
| Hook | Fungsi |
|---|---|
| `useRef` | Referensi komponen native (focus input, scroll FlatList) tanpa re-render |
| `useCallback` | Referensi fungsi stabil (renderItem/handler) |
| `useWindowDimensions` | Lebar/tinggi layar reaktif |
| `useFocusEffect` | Jalan tiap layar kembali fokus |

## useRef [hlm. 7]
Pindah fokus (`returnKeyType="next"` → `ref.current?.focus()`), scroll-to-top (`flatListRef.current?.scrollToOffset`), tanpa re-render.
```jsx
// components/QuickTransferInputs.jsx
import { useRef, useState } from "react";
import { TextInput, View, StyleSheet } from "react-native";

export function QuickTransferInputs() {
  const [accountNo, setAccountNo] = useState("");
  const [amount, setAmount] = useState("");
  const amountInputRef = useRef(null);
  return (
    <View style={styles.wrap}>
      <TextInput value={accountNo} onChangeText={setAccountNo} placeholder="Nomor Rekening Tujuan"
        keyboardType="numeric" returnKeyType="next"
        onSubmitEditing={() => amountInputRef.current?.focus()} style={styles.input} />
      <TextInput ref={amountInputRef} value={amount} onChangeText={setAmount}
        placeholder="Nominal Transfer (IDR)" keyboardType="numeric" style={styles.input} />
    </View>
  );
}
```

## Gesture Handler [hlm. 8–9]
Deteksi sentuhan di UI thread (60–120fps). Langkah: (1) `npx expo install` gesture-handler, reanimated, worklets; (2) bungkus root dengan `<GestureHandlerRootView style={{ flex: 1 }}>`; (3) `npx expo start -c`.
API hook v3: `useTapGesture`, `usePanGesture` + `GestureDetector` (double tap, pan, long press, pinch). Di v3 `onStart` → `onActivate`, `onEnd` → `onDeactivate`; set `runOnJS: true` jika callback memanggil setState.
```jsx
// components/DoubleTapBalance.jsx
import { GestureDetector, useTapGesture } from "react-native-gesture-handler";
import { StyleSheet, Text, View } from "react-native";

export function DoubleTapCard({ visible, onToggle }) {
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    runOnJS: true,
    onActivate: () => { onToggle(); },
  });
  return (
    <GestureDetector gesture={doubleTap}>
      <View style={styles.card}>
        <Text style={styles.hint}>Ketuk 2× untuk sembunyikan saldo</Text>
        <Text style={styles.val}>{visible ? "Rp 15.750.000" : "Rp ••••••••"}</Text>
      </View>
    </GestureDetector>
  );
}
```

## Slide-to-Confirm [hlm. 10]
`useSharedValue` hidup di UI thread; `scheduleOnRN` (react-native-worklets) menjadwalkan callback JS dengan aman.
```jsx
// src/components/molecules/SlideToConfirm.jsx
import { StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const MAX_SLIDE = 210;

export function SlideToConfirm({ onConfirm }) {
  const translateX = useSharedValue(0);
  const pan = usePanGesture({
    onUpdate: (e) => { translateX.value = Math.min(Math.max(0, e.translationX), MAX_SLIDE); },
    onDeactivate: () => {
      if (translateX.value > MAX_SLIDE * 0.8) scheduleOnRN(onConfirm);
      translateX.value = withSpring(0);
    },
  });
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  return (
    <View style={styles.track}>
      <Text style={styles.label}>Geser ke kanan untuk konfirmasi transfer ➜</Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumbStyle]}>
          <Text style={styles.arrow}>➜</Text>
        </Animated.View>
      </GestureDetector>
      {/* sisa file (penutup & styles) terpotong di slide */}
```

## React Router (web) vs React Navigation (mobile) [hlm. 12]
| React Router v7 | React Navigation v7 |
|---|---|
| Berbasis URL; BrowserRouter, Routes, Link, Outlet | NavigationContainer, Native Stack, Bottom Tabs |
| Halaman lama biasanya unmount | Layar di bawah stack **tetap mounted** |
| `useParams()`, `useNavigate()` | `route.params`, `navigation.navigate()` |

Instalasi [hlm. 13]: inti + navigator (npm), screens + safe-area (expo install), ikon `@expo/vector-icons` sudah tersedia.

## Native Stack [hlm. 14]
Memakai API asli (Fragment / UINavigationController). Cukup satu `NavigationContainer`; layar kedua otomatis punya tombol kembali.
```jsx
// src/navigation/BasicStack.jsx
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HomeScreen } from "../screens/HomeScreen";
import { TransactionDetailScreen } from "../screens/TransactionDetailScreen";

const Stack = createNativeStackNavigator();

export function BasicStack() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: "#006885" }, headerTintColor: "#FFFFFF", headerTitleStyle: { fontWeight: "700" } }}>
        <Stack.Screen name="Beranda" component={HomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} options={{ title: "Detail Mutasi" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

## Bottom Tabs [hlm. 15]
Ideal 3–5 tab; aktif #006885, non-aktif #64748B; ikon outline → filled.
```jsx
// src/navigation/MainTabs.jsx
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { HomeScreen } from "../screens/HomeScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { LocatorScreen } from "../screens/LocatorScreen";
import { ProfileScreen } from "../screens/ProfileScreen";

const Tab = createBottomTabNavigator();

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#006885",
        tabBarInactiveTintColor: "#64748B",
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Beranda: focused ? "home" : "home-outline",
            Mutasi: focused ? "receipt" : "receipt-outline",
            Lokasi: focused ? "location" : "location-outline",
            Profil: focused ? "person" : "person-outline",
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Beranda" component={HomeScreen} />
      <Tab.Screen name="Mutasi" component={HistoryScreen} />
      <Tab.Screen name="Lokasi" component={LocatorScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} /> {/* terpotong di slide, dilengkapi */}
    </Tab.Navigator>
  );
}
```

## Pola produksi: Tabs di DALAM Root Stack [hlm. 18]
`GestureHandlerRootView → SafeAreaProvider → NavigationContainer` → RootStack [MainTabs (tanpa header), TransactionDetail (push), TransferModal (modal)] → MainTabs [Beranda, Mutasi, Lokasi, Profil]. Alasan: Detail & Modal menutupi tab bar.

## Params antar layar [hlm. 19]
`navigation.navigate("TransactionDetail", { tx: item })`; baca `route.params?.tx`; kembali `navigation.goBack()`. Produksi: idealnya kirim `txId` saja.
```jsx
// screens/TransactionDetailScreen.jsx
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../theme/colors";
import { formatIDR } from "../utils/formatIDR";

export function TransactionDetailScreen({ route, navigation }) {
  const tx = route.params?.tx;
  if (!tx) return <Text style={{ padding: 20 }}>Data transaksi tidak ditemukan.</Text>;
  return (
    <View style={styles.container}>
      <View style={styles.receipt}>
        <Text style={styles.badge}>{tx.channel} · BERHASIL</Text>
        <Text style={styles.merchant}>{tx.merchant}</Text>
        <Text style={styles.amount}>{formatIDR(Math.abs(tx.amount))}</Text>
        <Text style={styles.meta}>Tanggal: {tx.date} | Ref: {tx.id}</Text>
      </View>
      <Pressable onPress={() => navigation.goBack()} style={styles.btn}>
        <Text style={styles.btnTxt}>Kembali ke Beranda</Text>
      </Pressable>
    </View>
  );
}
```

## Modal & RootNavigator [hlm. 20]
iOS `presentation: 'modal'` = sheet yang bisa swipe down.
```jsx
// src/navigation/RootNavigator.jsx
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MainTabs } from "./MainTabs";
import { TransactionDetailScreen } from "../screens/TransactionDetailScreen";
import { TransferModalScreen } from "../screens/TransferModalScreen";

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen}
        options={({ route }) => ({ title: route.params?.tx?.channel || "Detail Mutasi" })} />
      <Stack.Screen name="TransferModal" component={TransferModalScreen}
        options={{ presentation: "modal", title: "Transfer Cepat BI-FAST" }} />
    </Stack.Navigator>
  );
}
```

## useEffect([]) vs useFocusEffect [hlm. 21]
Layar lama tetap mounted, jadi `useEffect([])` tidak jalan lagi saat Back.
```jsx
import { useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";

useFocusEffect(
  useCallback(() => {
    loadAccountSummary();
    return () => console.log("Layar ditinggalkan");
  }, [])
);
```

## Expo Router [hlm. 22]
Dibangun di atas React Navigation; rute dari folder `app/` (mirip Next.js); kuat untuk Universal App & deep linking. Kelas fokus ke React Navigation v7 (deklarasi eksplisit; API dinamis & statis).

## Studi kasus [hlm. 23]
Tab bawah di jangkauan jempol; Stack untuk resi; Modal + pan gesture untuk aksi berisiko ("0 salah tap"); useFocusEffect menyegarkan saldo.

## Best practice [hlm. 24]
✅ GestureHandlerRootView; Tabs di dalam Root Stack; useFocusEffect + useCallback; uji back Android/iOS; `route.params?.id`.
❌ NavigationContainer ganda; fungsi/callback di params; setState langsung dari worklet tanpa `scheduleOnRN`; > 5 tab; useEffect([]) untuk refresh.

## Lab 3 (55 menit) [hlm. 26–27]
"RootStack + 4 MainTabs, klik mutasi → TransactionDetail via params, Slide-to-Confirm di TransferModal."
| Route | Jenis | Isi |
|---|---|---|
| Beranda | Tab 1 | BalanceCard, QuickActionRow, 5 mutasi; log useFocusEffect |
| Mutasi | Tab 2 | 15+ transaksi, filter kanal (QRIS/BI-FAST), ketuk → detail |
| Lokasi / Profil | Tab 3–4 | Placeholder peta Sesi 5; info trainee & tombol Logout |
| TransactionDetail | Stack card | `route.params.tx`, header dinamis |
| TransferModal | Stack modal | Input (useRef) + SlideToConfirm |

## Kuis Sesi 3 [hlm. 28–31]
1. **GestureDetector tidak merespons?** → Root belum dibungkus `GestureHandlerRootView style={{ flex: 1 }}`.
2. **useEffect tidak jalan setelah tutup modal?** → Home tetap mounted; pakai `useFocusEffect` + `useCallback`.

## Referensi Sesi 3 [hlm. 32]
- https://reactnavigation.org/docs/getting-started · /docs/use-focus-effect
- https://docs.swmansion.com/react-native-gesture-handler/ · https://docs.swmansion.com/react-native-reanimated/
- https://docs.expo.dev/guides/icons/

---

# SESI 4 (Deck 52): State & REST API

## Client vs Server State [hlm. 4, 10]
| Data | Alat | Catatan |
|---|---|---|
| Input form 1 layar | `useState` | Hilang saat layar ditutup |
| user, token, toggle saldo, tema | Zustand + Immer | Client state |
| Rekening, mutasi, profil API | TanStack Query `useQuery` | Cache, retry, refetch |
| POST login/transfer | `useMutation` + `invalidateQueries` | Server write |
| JWT persisten | Zustand persist + SecureStore adapter | < 2 KB; TanStack tidak menyimpannya |

Prinsip: data yang asalnya dari server tempatnya di TanStack Query, **bukan** Zustand. Keuntungan: ±60% lebih ringkas, pindah tab instan dari cache, `focusManager` & `onlineManager`, logout aman.

## useUiStore [hlm. 6]
Sintaks identik dengan web; tanpa Provider; Immer membolehkan "mutasi" nested; gunakan atomic selector `useUiStore((s) => s.balanceVisible)`.
```js
// src/stores/useUiStore.js
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export const useUiStore = create()(
  immer((set) => ({
    balanceVisible: true,
    prefs: { currency: "IDR", compactRows: false },
    toggleBalance: () => set((state) => { state.balanceVisible = !state.balanceVisible; }),
    hideBalance: () => set((state) => { state.balanceVisible = false; }),
    setCurrency: (code) => set((state) => { state.prefs.currency = code; }),
  }))
);
```

## useAuthStore [hlm. 7]
`persist(immer(...))` + `createJSONStorage(() => expoSecureAdapter)`; `partialize` hanya `token` & `user`. **Jangan** pakai AsyncStorage untuk auth.
```js
// src/stores/useAuthStore.js
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { expoSecureAdapter } from "../services/secureStorage";

export const useAuthStore = create()(
  persist(
    immer((set) => ({
      token: null,
      user: null,
      hasHydrated: false,
      setHasHydrated: (v) => set((s) => { s.hasHydrated = v; }),
      setSession: (token, user) => set((s) => { s.token = token; s.user = user; }),
      clearSession: () => set((s) => { s.token = null; s.user = null; }),
    })),
    {
      name: "wondr-auth-secure",
      storage: createJSONStorage(() => expoSecureAdapter),
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (s) => s?.setHasHydrated(true),
    }
  )
);
```

## Async hydration [hlm. 8]
Baca Keystore/Keychain asinkron (±50–150ms); tanpa cek `hasHydrated`, user yang sudah login melihat kedipan layar Login.
```jsx
// components/HydrationGate.jsx
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAuthStore } from "../stores/useAuthStore";
import { COLORS } from "../theme/colors";

export function HydrationGate({ children }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  if (!hasHydrated) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.label}>Memverifikasi sesi aman wondr Mini…</Text>
      </View>
    );
  }
  return children;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: COLORS.bniTeal, justifyContent: "center", alignItems: "center", gap: 12 },
  label: { color: "#E0F2FE", fontSize: 13, fontWeight: "600" },
});
```

## QueryClientProvider [hlm. 11]
`onlineManager` + NetInfo menunda request saat offline; `focusManager` + AppState refetch data stale; `staleTime` 30–60 dtk; di v5 `cacheTime` → `gcTime`.
```jsx
// src/providers/AppQueryProvider.jsx
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { QueryClient, QueryClientProvider, focusManager, onlineManager } from "@tanstack/react-query";

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((s) => setOnline(Boolean(s.isConnected)))
);

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, gcTime: 300_000, retry: 2 } },
});

export function AppQueryProvider({ children }) {
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (Platform.OS !== "web") focusManager.setFocused(st === "active");
    });
    return () => sub.remove();
  }, []);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

## apiClient [hlm. 12]
Base URL dari `EXPO_PUBLIC_API_URL`; sisipkan Bearer dari `useAuthStore.getState()` (bisa di luar komponen); tangkap 401; wajib `!res.ok` karena `fetch` tidak throw pada 4xx/5xx.
```js
// src/services/apiClient.js
import { useAuthStore } from "../stores/useAuthStore";
import { queryClient } from "../providers/AppQueryProvider";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:3001";

async function request(path, options = {}) {
  const token = useAuthStore.getState().token;
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    useAuthStore.getState().clearSession();
    queryClient.clear();
    throw new Error("Sesi Anda telah berakhir. Silakan login kembali.");
  }
  if (!res.ok) throw new Error(data.message || `Request gagal (${res.status}).`);
  return data;
}

export const apiClient = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
};
```

## localhost di HP [hlm. 13]
`fetch('http://localhost:3001/...')` di HP → `Network request failed`.
| Kondisi | URL |
|---|---|
| Android Emulator | `http://10.0.2.2:3001` |
| HP fisik 1 Wi-Fi | `http://<IP-LAN-laptop>:3001` (cek ipconfig/ifconfig) |
| HP Android + USB | `adb reverse tcp:3001 tcp:3001` lalu `http://127.0.0.1:3001` |
| Wi-Fi terisolasi | URL staging HTTPS / ngrok / Cloudflare Tunnel |

(iOS Simulator kebetulan bisa localhost, tapi putus di HP fisik.)

## useQuery di HomeScreen [hlm. 14]
`isPending` = muat pertama (spinner penuh); `isRefetching` = pull-to-refresh (daftar tetap tampil).
```jsx
// src/screens/HomeScreen.jsx (TanStack Query v5)
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../services/apiClient";
import { COLORS, ui } from "../theme/styles";

export function HomeScreen() {
  const { data, isPending, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiClient.get("/api/dashboard"),
  });
  if (isPending) return (
    <View style={ui.center}>
      <ActivityIndicator size="large" color={COLORS.bniTeal} />
      <Text style={ui.muted}>Memuat rekening wondr Mini…</Text>
    </View>
  );
  if (isError) return (
    <View style={ui.center}>
      <Text style={ui.error}>{error.message}</Text>
      <Pressable onPress={() => refetch()} style={ui.retryBtn}><Text style={ui.retryText}>Coba Lagi</Text></Pressable>
    </View>
  );
  return (
    <FlatList
      data={data?.transactions ?? []} keyExtractor={(i) => i.id}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} />}
      ListEmptyComponent={<Text style={ui.muted}>Belum ada transaksi.</Text>}
      renderItem={({ item }) => <TransactionItem item={item} />}
    />
  );
} // penutup dilengkapi (terpotong di slide)
```

## useMutation [hlm. 15]
`mutationFn`, `mutate(payload)`, `isPending` (disable tombol, cegah double transfer), `onSuccess`.
```js
// hooks/useLoginAndTransfer.js
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../services/apiClient";
import { useAuthStore } from "../stores/useAuthStore";

export function useLoginMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (creds) => apiClient.post("/api/auth/login", creds),
    onSuccess: (res) => { setSession(res.token, res.user); },
  });
}

export function useTransferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.post("/api/transfers", payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}
```

## OWASP MASVS-STORAGE & POJK [hlm. 18]
Data sensitif (access/refresh token, PIN, PII) dilarang plain-text (AsyncStorage) dan tidak boleh bocor ke log atau cache sesi sebelumnya. Di Android rooted/backup tak terenkripsi, AsyncStorage mudah dibaca. Risiko: temuan pentest, account takeover, pelanggaran POJK 11/2022 & UU PDP.

## AsyncStorage vs SecureStore [hlm. 19]
- **AsyncStorage:** tidak terenkripsi; hanya untuk tema, bahasa, status onboarding; payload boleh besar.
- **expo-secure-store:** Android Keystore / iOS Keychain; < 2.048 byte; jalan di Expo Go & production.
- Jangan campur store preferensi dan auth.

## expoSecureAdapter [hlm. 20]
Memetakan `getItem/setItem/removeItem`; `try/catch` agar gagal baca tidak menjatuhkan app; SecureStore tidak ada di web.
```js
// src/services/secureStorage.js
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export const expoSecureAdapter = {
  getItem: async (name) => {
    if (Platform.OS === "web") return null;
    try { return await SecureStore.getItemAsync(name); } catch { return null; }
  },
  setItem: async (name, value) => {
    if (Platform.OS === "web") return;
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name) => {
    if (Platform.OS === "web") return;
    await SecureStore.deleteItemAsync(name);
  },
};
```

## Conditional Navigator & logout [hlm. 21]
3 lapis: HydrationGate; `token === null` → RootNavigator dihancurkan (Back tidak bisa kembali); `queryClient.clear()` + useFocusEffect.
```jsx
// src/navigation/AppRouter.jsx
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthStore } from "../stores/useAuthStore";
import { queryClient } from "../providers/AppQueryProvider";
import { HydrationGate } from "../components/HydrationGate";
import { LoginScreen } from "../screens/LoginScreen";
import { RootNavigator } from "./RootNavigator";

const AuthStack = createNativeStackNavigator();

export function AppRouter() {
  const token = useAuthStore((s) => s.token);
  return (
    <HydrationGate>
      {token ? (<RootNavigator />) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
        </AuthStack.Navigator>
      )}
    </HydrationGate>
  );
}

// Helper Logout Bersih (dipanggil dari ProfileScreen)
export function performSafeLogout() {
  useAuthStore.getState().clearSession();
  queryClient.clear();
}
```

## Studi kasus [hlm. 22]
Startup tanpa kedipan; sync otomatis saat online/fokus/setelah transfer; logout tanpa jejak di RAM & disk ("0 data bocor"). Kepatuhan: OWASP MASVS, BI SNAP, POJK.

## Best practice [hlm. 23]
✅ Pisahkan client/server state; focusManager & onlineManager; token di SecureStore + partialize + hasHydrated; clear cache saat logout/401; `EXPO_PUBLIC_API_URL` + RefreshControl.
❌ Array API disalin ke Zustand; token/PII di AsyncStorage; `console.log` token atau rahasia di `EXPO_PUBLIC_*`; hardcode localhost; cache hidup setelah logout.

## Lab 4 (60 menit) [hlm. 25–26]
1. (20m) zustand, immer, secure-store → adapter, useAuthStore, useUiStore, HydrationGate, conditional navigator.
2. (25m) AppQueryProvider, apiClient, LoginScreen (consent UU PDP + `secureTextEntry`) + `useLoginMutation`, Dashboard `useQuery` + RefreshControl + "Coba Lagi".
3. (15m) Uji: restart (sesi pulih), matikan server (error + Retry), logout (Back tidak bisa ke Beranda), pull-to-refresh.

## Audit Hari 2 [hlm. 27]
| Zustand & Query (50%) | % | Keamanan & Network (50%) | % |
|---|---|---|---|
| Client state di Zustand | 15 | Token hanya di SecureStore | 20 |
| useQuery & useMutation | 15 | Logout & 401 bersih total | 10 |
| focus/online manager | 10 | HydrationGate + Back aman | 10 |
| 4 state UI (pending, error+retry, empty, refresh) | 10 | API URL bersih + data sintetis | 10 |

## Kuis Sesi 4 [hlm. 28–31]
1. **Kenapa mutasi API di TanStack Query?** → Server state: caching, staleTime, retry, refetch fokus/online, pull-to-refresh otomatis.
2. **Kenapa `queryClient.clear()` saat logout?** → Cache saldo/mutasi user lama di RAM bisa tampil ke user berikutnya.

## Referensi Sesi 4 [hlm. 32]
- https://zustand.docs.pmnd.rs/ · https://immerjs.github.io/immer/
- https://tanstack.com/query/latest/docs/framework/react/react-native
- https://docs.expo.dev/versions/latest/sdk/securestore/ · https://mas.owasp.org/MASVS/

---

# SESI 5 (Deck 53): Maps, GPS & Lokasi BNI

## Konteks [hlm. 4]
3 kanal (Cabang, ATM, Agen46); consent lokasi eksplisit (UU PDP); 2 jalur peta (native SDK vs Expo Go); koordinat 100% sintetis Jakarta; API key tidak bocor di Git.

## Perbandingan solusi peta [hlm. 6]
| SDK | Mesin | Expo | Cocok | Batasan |
|---|---|---|---|---|
| react-native-maps | Google (Android), Apple/Google (iOS) | Config plugin + Dev Build | Produksi standar | Butuh Google Cloud Billing untuk API key |
| expo-maps | Google & Apple Maps | Plugin + Dev Build (SDK 55+) | Proyek Expo baru | API masih berkembang |
| @rnmapbox/maps | Mapbox vector, custom style, offline | Plugin + EAS Secret `sk.*` + Dev Build | Brand kustom, rute, clustering | Tidak jalan di Expo Go |
| Leaflet + WebView | OpenStreetMap | 100% Expo Go | Demo/prototipe tanpa kartu kredit | Lebih berat; perlu internet |

## Google Maps config [hlm. 7]
Tidak perlu edit AndroidManifest; aktifkan Maps SDK; lalu `npx expo run:android` atau `eas build --profile development`.
```js
// app.config.js
module.exports = ({ config = {} } = {}) => ({
  ...config,
  name: "wondr Mini",
  slug: "wondr-mini-odp",
  android: { ...config.android, package: "id.co.bni.odp.wondrmini" },
  plugins: [
    ...(config.plugins || []),
    ["react-native-maps", { androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY }],
    ["expo-location", { locationWhenInUsePermission: "wondr Mini butuh lokasi untuk mencari ATM & Agen46 terdekat." }],
  ],
});
```

## Mapbox: pk.* vs sk.* [hlm. 8]
`sk.*` (Downloads Token) hanya saat build, simpan di EAS Secrets (`RNMAPBOX_MAPS_DOWNLOAD_TOKEN`), **dilarang** masuk JSX/Git. `pk.*` untuk runtime, batasi scope & URL/app.
```jsx
// app.config.js:
// plugins: [["@rnmapbox/maps", { RNMapboxMapsDownloadToken: process.env.RNMAPBOX_MAPS_DOWNLOAD_TOKEN }]]
import Mapbox from "@rnmapbox/maps";
Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN);

export function MapboxBranchScreen() {
  return (
    <Mapbox.MapView style={{ flex: 1 }}>
      <Mapbox.Camera zoomLevel={13} centerCoordinate={[106.8229, -6.2088]} /> {/* [lng, lat] */}
      <Mapbox.PointAnnotation id="grha-bni" coordinate={[106.8229, -6.2088]} />
    </Mapbox.MapView>
  );
}
```

## Dua jalur di kelas [hlm. 9]
- **A: Expo Go + Leaflet WebView:** nol billing, tetap pakai expo-location, kontrak props identik dengan MapView.
- **B: Development Build:** wajib untuk react-native-maps, expo-maps, Mapbox; GPU 60fps; standar .apk/.aab produksi.

## Risiko API key & biaya [hlm. 10]
| ID | Risiko | Tingkat | Mitigasi | Pemilik |
|---|---|---|---|---|
| M-01 | Google key tanpa restriksi → tagihan melonjak | Critical | Kunci ke package + SHA-1, batas quota | Mobile/Cloud |
| M-02 | `sk.*` ter-commit / di EXPO_PUBLIC | Critical | EAS Secrets; revoke jika bocor | DevSecOps |
| M-03 | GPS akurat ke log/pihak ketiga | High | Hitung jarak lokal; nol console.log koordinat | Mobile |
| M-04 | Geocoding/Directions tiap `onRegionChange` | Medium | `onRegionChangeComplete` + debounce / `Linking` | Mobile |

`EXPO_PUBLIC_*` tertanam di bundle & bisa dibaca: restriksi di console adalah benteng utama.

## UU PDP 27/2022 untuk lokasi [hlm. 12]
Lokasi GPS = data pribadi (slide merujuk Pasal 20 & 21): persetujuan eksplisit, tujuan transparan, seminimal mungkin. Jangan minta izin di splash; minta saat tab Lokasi dibuka; hanya foreground (bukan `ACCESS_BACKGROUND_LOCATION`); jika ditolak, banner sopan + fallback Jakarta Pusat.

## Siklus permission [hlm. 13]
Kartu edukasi → `requestForegroundPermissionsAsync()` saat tombol ditekan → granted: `getCurrentPositionAsync`, denied: default (-6.2088, 106.8229) → render pin & jarak. Ubah izin: `Linking.openSettings()`. Gunakan `Accuracy.Balanced` (±1 dtk, hemat baterai).

## useUserLocation [hlm. 14]
```js
// src/hooks/useUserLocation.js
import { useState, useCallback } from "react";
import * as Location from "expo-location";

export const DEFAULT_JAKARTA = { latitude: -6.2088, longitude: 106.8229 };

export function useUserLocation() {
  const [coords, setCoords] = useState(DEFAULT_JAKARTA);
  const [status, setStatus] = useState("idle"); // idle|loading|granted|denied

  const requestLocation = useCallback(async () => {
    setStatus("loading");
    try {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        setCoords(DEFAULT_JAKARTA);
        return setStatus("denied");
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      setStatus("granted");
    } catch {
      setCoords(DEFAULT_JAKARTA);
      setStatus("denied");
    }
  }, []);
  return { coords, status, requestLocation };
}
```

## MapView [hlm. 15]
`initialRegion` (delta makin kecil = zoom makin dekat), `animateToRegion`, `showsUserLocation`. MapView **wajib** punya ukuran.
```jsx
// components/NativeBranchMap.jsx
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView from "react-native-maps";

export function NativeBranchMap({ userCoords, children }) {
  const mapRef = useRef(null);
  const recenter = () => {
    mapRef.current?.animateToRegion({ ...userCoords, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 600);
  };
  return (
    <View style={styles.wrap}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFillObject} showsUserLocation
        initialRegion={{ ...userCoords, latitudeDelta: 0.06, longitudeDelta: 0.06 }}>
        {children}
      </MapView>
      <Pressable onPress={recenter} style={styles.fab}><Text style={styles.fabText}>Lokasi Saya</Text></Pressable>
    </View>
  );
}
```

## Marker kustom [hlm. 18]
Cabang #006885 (CS, buka rekening, setor besar); ATM #1d3d70 (24 jam); Agen46 #f15a22 (laku pandai). Ketuk pin → `setSelected` → kartu bawah (lebih konsisten daripada Callout). Custom child Marker: `tracksViewChanges={false}`.
```jsx
// components/BranchMarkers.jsx
import { Marker } from "react-native-maps";
const PIN_COLORS = { Cabang: "#006885", ATM: "#1d3d70", Agen46: "#f15a22" };

export function BranchMarkers({ branches, onSelect }) {
  return branches.map((loc) => (
    <Marker key={loc.id} coordinate={{ latitude: loc.lat, longitude: loc.lng }}
      title={loc.name} description={`${loc.type} · ${loc.hours}`}
      pinColor={PIN_COLORS[loc.type] || "#006885"} onPress={() => onSelect(loc)} />
  ));
}
```

## Leaflet di WebView + postMessage [hlm. 19]
Pin diklik → `window.ReactNativeWebView.postMessage(id)` → `onMessage` → `onSelect`.
```jsx
// components/ExpoGoLeafletMap.jsx
import { useMemo } from "react";
import { WebView } from "react-native-webview";

export function ExpoGoLeafletMap({ userCoords, branches, onSelect }) {
  const html = useMemo(() => {
    const pts = JSON.stringify(branches);
    const { latitude: lat, longitude: lng } = userCoords;
    return `<!doctype html><html><head>
      <meta name="viewport" content="width=device-width,initial-scale=1"/>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div>
      <script>
        const m=L.map('m').setView([${lat},${lng}],13);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(m);
        const col={Cabang:'#006885',ATM:'#1d3d70',Agen46:'#f15a22'};
        ${pts}.forEach(b=>L.circleMarker([b.lat,b.lng],{radius:9,fillColor:col[b.type],
          color:'#fff',weight:2,fillOpacity:1}).addTo(m)
          .on('click',()=>window.ReactNativeWebView.postMessage(b.id)));
      </script></body></html>`;
  }, [userCoords.latitude, userCoords.longitude, branches]);

  return (
    <WebView style={{ flex: 1 }} source={{ html }}
      onMessage={(e) => onSelect(branches.find((b) => b.id === e.nativeEvent.data))} />
  );
}
```

## Haversine & filter [hlm. 20]
Gratis, tanpa latensi, koordinat tidak keluar HP. Bungkus dengan `useMemo`.
```js
// src/utils/geoDistance.js
const toRad = (deg) => (deg * Math.PI) / 180;

export function getDistanceKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function filterAndSortLocations(list, category, origin) {
  return list
    .filter((item) => category === "Semua" || item.type === category)
    .map((item) => ({ ...item, distanceKm: getDistanceKm(origin, { latitude: item.lat, longitude: item.lng }) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
```

## Deep-link rute [hlm. 21]
Tanpa biaya Directions API; dapat lalu lintas & suara; fallback web.
```js
// src/utils/openDirections.js
import { Alert, Linking, Platform } from "react-native";

export async function openExternalDirections(lat, lng, label) {
  const encoded = encodeURIComponent(label);
  const nativeUrl = Platform.select({
    ios: `maps:0,0?q=${encoded}@${lat},${lng}`,
    android: `geo:${lat},${lng}?q=${lat},${lng}(${encoded})`,
  });
  const webFallback = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  try {
    const supported = nativeUrl && (await Linking.canOpenURL(nativeUrl));
    await Linking.openURL(supported ? nativeUrl : webFallback);
  } catch {
    Alert.alert("Tidak Dapat Membuka Peta", "Silakan cek aplikasi peta di HP Anda.");
  }
}
```

## Studi kasus [hlm. 22]
Di banyak kecamatan titik terdekat adalah Agen46; warna pin mempercepat keputusan; tetap "100% usable" walau GPS ditolak.

## Best practice [hlm. 23]
✅ Rationale sebelum izin; fallback berguna; restriksi key + `sk.*` di EAS Secrets; Haversine + Linking; `flex: 1` & `tracksViewChanges={false}`.
❌ Pop-up GPS di splash; background location; commit key; log GPS asli; panggil Directions di `onRegionChange`.

## Lab 5 (60 menit) [hlm. 25–27]
"≥ 8 titik sintetis Jakarta + filter chip + kartu detail + jarak km + fallback."
1. (15m) `src/data/syntheticBranches.js`, `useUserLocation.js`, kartu edukasi.
2. (25m) ExpoGoLeafletMap / NativeBranchMap, chip Semua·Cabang·ATM·Agen46, jarak "X,X km".
3. (20m) Kartu bawah (nama, badge, jam, jarak, Buka Rute); uji Allow **dan** Deny. Di emulator: Extended Controls → Location.

Checklist: peta tampil penuh + warna per kategori 20%; filter akurat 15%; tap pin + Buka Rute 15%; rationale sebelum dialog 20%; Deny tanpa crash 15%; nol secret di JSX + koordinat sintetis 15%.

## Kuis Sesi 5 [hlm. 28–31]
1. **GPS ditolak?** → Peta tetap jalan dengan fallback + pesan sopan + opsi ubah izin.
2. **Kenapa @rnmapbox/maps gagal di Expo Go?** → Butuh kode native kustom; wajib Development Build.

## Referensi Sesi 5 [hlm. 32]
- https://docs.expo.dev/versions/latest/sdk/location/ · /sdk/map-view/
- https://leafletjs.com/ · https://developers.google.com/maps/api-security-best-practices
- https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022

---

# SESI 6 (Deck 54): Firebase / Firestore CRUD

## Batas arsitektur bank [hlm. 4]
- **Core Banking / Backend ALP:** saldo, mutasi BI-FAST/QRIS, otorisasi transfer (REST + TanStack Query; diaudit OJK).
- **Firestore (BaaS):** fitur pendukung real-time (Target Tabungan / wondr Growth, catatan, tiket bantuan); prototipe cepat.
- **Sandbox:** nol PII; wajib Security Rules (bukan Test Mode); kode Firestore di `src/services/`.

## JS SDK vs React Native Firebase [hlm. 6]
- **`firebase` (JS SDK, dipakai):** jalan di Expo Go; API modular v9+/v11+; Firestore, listener, Auth.
- **`@react-native-firebase`:** native, wajib Dev Build; Crashlytics, Analytics, FCM, offline kuat; jalur upgrade produksi.

## Model data [hlm. 7]
Collection `savings_goals` → Document (Auto-ID) → Fields: `title` (string), `targetAmount`, `currentAmount` (number), `category`, `ownerId` (= `request.auth.uid`), `createdAt` (`serverTimestamp()`). Collection dibuat otomatis saat dokumen pertama; perubahan mendorong update ke semua `onSnapshot` aktif.

## Setup [hlm. 8]
1. console.firebase.google.com → Create Project → Firestore (asia-southeast2 Jakarta / asia-southeast1 Singapura) → Authentication → Anonymous → Enable.
2. Daftarkan Web App (`</>`) → salin firebaseConfig.
3. `npm install firebase`; kredensial di `.env` prefiks `EXPO_PUBLIC_FIREBASE_*`; `.env` di `.gitignore`.

## firebaseConfig.js [hlm. 9]
`getApps()` mencegah error app duplikat saat Fast Refresh. UID anonim bersifat sementara per reload; untuk persisten: `initializeAuth` + `getReactNativePersistence(AsyncStorage)`. Setelah ubah `.env`: `npx expo start -c`.
```js
// src/services/firebaseConfig.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app); // Ephemeral UID per sesi Expo Go

export async function ensureAnonymousSession() {
  if (auth.currentUser) return auth.currentUser;
  const { user } = await signInAnonymously(auth);
  return user;
}
```

## Peta CRUD [hlm. 11]
| Operasi | Fungsi | Referensi |
|---|---|---|
| Create | `addDoc` | `collection(db, "savings_goals")` |
| Read | `getDocs` / `onSnapshot` | collection / query |
| Update | `updateDoc` | `doc(db, "savings_goals", id)` |
| Delete | `deleteDoc` | `doc(...)` |

## Create dengan validasi [hlm. 12]
Pakai `serverTimestamp()`, bukan jam HP.
```js
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";
const goalsCol = collection(db, "savings_goals");

export async function createGoal({ title, targetAmount, category, ownerId }) {
  const cleanTitle = title.trim();
  const numericTarget = Number(targetAmount);
  if (!cleanTitle || Number.isNaN(numericTarget) || numericTarget <= 0) {
    throw new Error("Judul dan nominal target harus diisi dengan benar.");
  }
  const docRef = await addDoc(goalsCol, {
    title: cleanTitle, targetAmount: numericTarget, currentAmount: 0,
    category: category || "Umum", ownerId, createdAt: serverTimestamp(),
  });
  return docRef.id;
}
```

## getDocs vs onSnapshot [hlm. 13]
`getDocs` hemat kuota (cocok dengan useQuery); `onSnapshot` real-time. Selalu beri `onError`; gabungkan `{ id: d.id, ...d.data() }`.
```js
import { getDocs, onSnapshot } from "firebase/firestore";

export async function fetchGoalsOnce(q) {
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeGoals(q, onData, onError) {
  const unsubscribe = onSnapshot(q,
    (snapshot) => onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError?.(err.message || "Gagal memuat target tabungan.")
  );
  return unsubscribe; // WAJIB dikembalikan untuk cleanup
}
```

## Cleanup listener [hlm. 14]
Tanpa unsubscribe: listener menumpuk, setState di komponen mati, baterai & tagihan read terkuras.
```js
useEffect(() => {
  setLoading(true);
  const unsubscribe = subscribeGoals(goalsQuery,
    (rows) => { setGoals(rows); setLoading(false); },
    (msg) => { setError(msg); setLoading(false); }
  );
  return () => unsubscribe();
}, [ownerId]);
```

## Update & Delete [hlm. 15]
`updateDoc` hanya field yang disebut; `increment` atomik (cegah race condition); hapus wajib konfirmasi.
```js
import { Alert } from "react-native";
import { deleteDoc, doc, increment, updateDoc } from "firebase/firestore";
import { db } from "./firebaseConfig";

export async function addSavingsProgress(goalId, addAmount) {
  await updateDoc(doc(db, "savings_goals", goalId), { currentAmount: increment(Number(addAmount)) });
}
export async function renameGoal(goalId, newTitle) {
  await updateDoc(doc(db, "savings_goals", goalId), { title: newTitle.trim() });
}
export function confirmDeleteGoal(goal, onDeleted) {
  Alert.alert("Hapus Target Tabungan?", `Yakin hapus "${goal.title}"?`, [
    { text: "Batal", style: "cancel" },
    { text: "Hapus", style: "destructive", onPress: async () => {
        await deleteDoc(doc(db, "savings_goals", goal.id));
        onDeleted?.();
    } },
  ]);
}
```

## Query [hlm. 18]
Filter di server (`ownerId`), hemat read, `orderBy("createdAt","desc")`. `where` + `orderBy` beda field butuh **Composite Index** (klik tautan di pesan error).
```js
import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { db } from "./firebaseConfig";

export function buildUserGoalsQuery(ownerId, category = "Semua") {
  const baseCol = collection(db, "savings_goals");
  if (category !== "Semua") {
    return query(baseCol, where("ownerId", "==", ownerId), where("category", "==", category),
      orderBy("createdAt", "desc"), limit(25));
  }
  return query(baseCol, where("ownerId", "==", ownerId), orderBy("createdAt", "desc"), limit(25));
}
```

## Service layer final [hlm. 19]
Layar tidak perlu tahu sintaks Firestore; mudah di-mock (Sesi 7) dan dimigrasi ke REST ALP (Sesi 8).
```js
// src/services/goalService.js
import { addDoc, collection, deleteDoc, doc, increment, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "./firebaseConfig";
const COL = "savings_goals";

export function subscribeUserGoals(ownerId, onData, onError) {
  const q = query(collection(db, COL), where("ownerId", "==", ownerId), orderBy("createdAt", "desc"));
  return onSnapshot(q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError?.(err.message));
}
export const createGoal = (ownerId, { title, targetAmount, category }) =>
  addDoc(collection(db, COL), {
    ownerId, title: title.trim(), targetAmount: Number(targetAmount),
    currentAmount: 0, category, createdAt: serverTimestamp(),
  });
export const topUpGoal = (id, amount) => updateDoc(doc(db, COL, id), { currentAmount: increment(Number(amount)) });
export const removeGoal = (id) => deleteDoc(doc(db, COL, id));
```

## Security Rules [hlm. 20]
`apiKey` hanya pengenal proyek publik. Test Mode (`if true`) = terbuka ke dunia. Wajib: `request.auth != null && request.auth.uid == resource.data.ownerId`, validasi `title` string ≤ 60 karakter, `targetAmount` integer positif. (Slide tidak menyertakan kode rules lengkap.)

## Risiko tata kelola [hlm. 21]
| ID | Risiko | Tingkat | Mitigasi | Pemilik |
|---|---|---|---|---|
| F-01 | PII asli di sandbox | Critical | 100% sintetis | Seluruh squad |
| F-02 | Test Mode kedaluwarsa 30 hari / siapa pun bisa hapus | Critical | Rules eksplisit | Mobile/Cloud |
| F-03 | Lupa unsubscribe / query tanpa limit | High | cleanup + `limit(25)` | Mobile |
| F-04 | Region tidak sesuai residensi data | Medium | asia-southeast2 | Cloud/Risk |

## Studi kasus [hlm. 22]
Target Dana Darurat/Pendidikan/Liburan; pola sama untuk tiket bantuan & antrean cabang; sync < 300ms; core banking tetap terpisah.

## Best practice [hlm. 23]
✅ goalService terpisah; `return () => unsubscribe()`; serverTimestamp/increment/where/limit; rules; data sintetis + `.env`.
❌ Firestore mentah di JSX; listener tanpa cleanup; Test Mode terbuka; NIK/rekening asli; unduh semua lalu filter di HP.

## Lab 6 (60 menit) [hlm. 25–27]
1. (20m) Anonymous Auth, `.env`, firebaseConfig, goalService, Security Rules.
2. (25m) `GoalsScreen.jsx`: progress bar, + Tambah Target (modal), +Rp500rb, Hapus (Alert), state loading/error/empty.
3. (15m) Live sync Console ↔ HP (< 1 dtk), cek cleanup, 0 PII.

Audit: CRUD penuh 20%; onSnapshot + cleanup 20%; terisolasi di service 10%; rules aktif 20%; `.env` gitignore 15%; data sintetis 15%.

## Kuis Sesi 6 [hlm. 28–31]
1. **Lupa unsubscribe?** → Listener tetap hidup: memory leak, update state mati, kuota read terkuras.
2. **"Aman karena cuma app kita punya apiKey" keliru?** → apiKey terbaca dari bundle; keamanan ditegakkan Security Rules.

## Referensi Sesi 6 [hlm. 32]
- https://firebase.google.com/docs/firestore · /docs/firestore/security/get-started
- https://docs.expo.dev/guides/using-firebase/ · https://rnfirebase.io/

---

# SESI 7 (Deck 55): Debugging, Testing, Build & Publishing

## Release quality gate [hlm. 4]
Jalan di laptop belum berarti siap rilis (POJK 11/2022, SEOJK 29/2022): debugging → automated test → verifikasi build → kontrol keamanan. Misi: debug via DevTools, 3+ test, EAS Preview Build.

## React Native DevTools [hlm. 6]
Pengganti Flipper; tekan `j` di terminal Expo; Hermes; jalan di Expo Go & Dev Build.
- Console/LogBox: stack trace (source map), warning performa FlatList.
- Network: header Bearer, 401/500, URL.
- Components: props, state, re-render berlebih.
- `adb logcat *:E`: force close sebelum JS jalan.

## 6 bug tersering [hlm. 7]
| Gejala | Penyebab / Solusi |
|---|---|
| Network request failed | URL localhost → `EXPO_PUBLIC_API_URL`, cek Network Inspector |
| Text strings must be rendered | `{count && ...}` → `Boolean(count)` / ternary |
| Layar/peta putih | Parent butuh `flex: 1` / tinggi eksplisit |
| App makin lambat | Listener tanpa cleanup |
| Login berkedip / 401 loop | HydrationGate, header Bearer, `queryClient.clear()` |
| Force close tanpa RedBox | GestureHandlerRootView / API key Maps → `adb logcat *:E \| grep ReactNative` |

## Prinsip testing [hlm. 8]
Uji perilaku yang dilihat nasabah (render → press → teks tampil), bukan detail internal state (React Native Testing Library).

## Setup jest-expo [hlm. 9]
RNTL v14+ (React 19): `render` & `userEvent` async, pakai `test-renderer`. Di starter: `npm test` = test-runner.mjs, `npm run test:jest` = jest-expo.
```json
{
  "scripts": { "test": "jest", "test:watch": "jest --watchAll" },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native|expo|@expo|@react-navigation|zustand))"
    ]
  }
}
```

## Contoh test [hlm. 10]
```jsx
// src/__tests__/TransferAndBalance.test.jsx
import { render, screen, userEvent } from "@testing-library/react-native";
import { BalanceCard } from "../components/BalanceCard";
import { TransferScreen } from "../screens/TransferScreen";
import { apiClient } from "../services/apiClient";

test("1) Mengetuk tombol mata menyembunyikan nominal saldo", async () => {
  const user = userEvent.setup();
  await render(<BalanceCard balance={12_500_000} />);
  expect(screen.getByText("Rp 12.500.000")).toBeOnTheScreen();
  await user.press(screen.getByLabelText("Sembunyikan saldo"));
  expect(screen.getByText("Rp ••••••••")).toBeOnTheScreen();
});

test("2) Menolak nominal transfer melebihi saldo harian", async () => {
  const user = userEvent.setup();
  await render(<TransferScreen availableBalance={500_000} />);
  await user.type(screen.getByPlaceholderText("Nominal IDR"), "900000");
  await user.press(screen.getByText("Kirim Transfer"));
  expect(screen.getByText(/Saldo tidak mencukupi/i)).toBeOnTheScreen();
});

test("3) Menampilkan banner error saat REST API gagal", async () => {
  const user = userEvent.setup();
  jest.spyOn(apiClient, "post").mockRejectedValueOnce(new Error("Server sibuk"));
  await render(<TransferScreen availableBalance={5_000_000} />);
  await user.type(screen.getByPlaceholderText("Nominal IDR"), "100000");
  await user.press(screen.getByText("Kirim Transfer"));
  expect(await screen.findByText(/Server sibuk/i)).toBeOnTheScreen();
});
```

## app.json siap rilis [hlm. 12]
`android.package` **tidak bisa diubah** setelah unggah pertama; `versionCode` wajib naik tiap rilis; `version` yang dilihat user; ikon 1024×1024; izin minimal.
```json
{
  "expo": {
    "name": "wondr Mini ODP",
    "slug": "wondr-mini-odp",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "splash": { "image": "./assets/splash-icon.png", "resizeMode": "contain", "backgroundColor": "#006885" },
    "android": {
      "package": "id.co.bni.odp.wondrmini",
      "versionCode": 1,
      "adaptiveIcon": { "foregroundImage": "./assets/adaptive-icon.png", "backgroundColor": "#006885" }
    }
  }
}
```

## .apk vs .aab [hlm. 13]
- **.apk (profil preview):** install langsung via QR; semua arsitektur (lebih besar); untuk mentor/panelis/QA; ditolak Play untuk aplikasi baru.
- **.aab (profil production):** wajib di Play; dipecah jadi APK ramping (hemat 20–40%); tidak bisa install langsung; pakai Play App Signing.

## eas.json [hlm. 14]
```json
{
  "cli": { "version": ">= 14.0.0", "appVersionSource": "remote" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "android": { "buildType": "apk" } },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "env": { "EXPO_PUBLIC_API_URL": "https://alp-staging.example.internal" }
    },
    "production": { "autoIncrement": true, "android": { "buildType": "app-bundle" } }
  },
  "submit": { "production": {} }
}
```
Workflow [hlm. 15]: `npx expo-doctor && npm test` → `eas login` + `eas build:configure` → `eas build --platform android --profile preview` → scan QR.

## Pipeline rilis Play [hlm. 18]
1. Build & sign .aab (Upload Key). 2. Internal Testing (≤ 100 penguji, hitungan menit). 3. Closed Testing / UAT (lengkapi Data Safety & privasi). 4. Staged rollout 5% → 20% → 100%, pantau crash-free > 99,5%; lonjakan crash → **Halt Rollout**. Review production pertama 1–7 hari kerja.

## Jenis akun [hlm. 19]
- **Personal:** $25 sekali; wajib closed test ≥ 12 penguji selama 14 hari; dilarang untuk aplikasi finansial resmi.
- **Organisasi + D-U-N-S:** wajib untuk Financial Services; bebas aturan 12/14; RBAC.

## Target SDK & signing [hlm. 20]
Menurut slide: mulai 2026 wajib Android 16 (API 36), .aab, Play App Signing. Expo SDK 57/58 menangani targetSdk 36 & arm64. Hindari library 32-bit; simpan Upload Key di EAS Credentials/HSM; isi Financial Features & Data Safety.

## Data Safety Form [hlm. 21]
| Kategori | Deklarasi | wondr Mini |
|---|---|---|
| Lokasi | Approximate/Precise | Opsional saat tab Lokasi; tidak dibagikan; ada fallback |
| Finansial & akun | User ID, token, transaksi | TLS + SecureStore; tautan hapus akun/data |
| SDK pihak ketiga | Data oleh Firebase/Maps | Tanggung jawab developer; audit package.json |
| Privacy Policy | URL publik aktif, Bahasa Indonesia | Tujuan, retensi, kontak DPO |

## Release gate BNI (simulasi) [hlm. 22]
jest-expo + expo-doctor lulus → 0 log token/PII, 0 secret di bundle, izin minimal → Internal → Closed UAT → staged rollout.

## Do & Don't [hlm. 23]
✅ test + doctor sebelum build; preview=.apk, production=.aab; naikkan versionCode; API 36; audit Data Safety; screenshot sintetis 16:9/9:16.
❌ Menonaktifkan test gagal; commit keystore `.jks`/secret; akun personal; URL localhost/http di production; izin SMS/Contacts/background location tak terpakai.

## Lab 7 (55 menit) [hlm. 25–27]
1. (15m) Perbaiki 3 bug: 401/network tak tertangani; overflow / `keyExtractor` hilang; `onSnapshot` tanpa unsubscribe.
2. (20m) 3 test: toggle saldo, transfer > saldo ditolak, mock error → banner retry.
3. (10m) app.json (`id.co.bni.odp.<squad>`, versionCode 1) + eas.json + expo-doctor.
4. (10m) `eas build ... preview` (antrean 10–20 mnt); cadangan: `npx expo export` + demo Expo Go.

Checklist: 3 bug beres 20%; 3 test hijau 20%; 0 log rahasia 10%; app.json rapi 15%; eas.json + doctor 20%; kontrak endpoint ALP siap 15%.

## Kuis Sesi 7 [hlm. 28–31]
1. **Kenapa .aab?** → Play memecahnya jadi APK optimal per perangkat, unduhan lebih kecil.
2. **Syarat rilis app bank 2026?** → Akun Organisasi + D-U-N-S, target API 36, Play App Signing, Data Safety akurat.

## Referensi Sesi 7 [hlm. 32]
- https://reactnative.dev/docs/debugging · https://docs.expo.dev/develop/unit-testing/
- https://docs.expo.dev/build/introduction/ · https://developer.android.com/google/play/requirements/target-sdk
- https://support.google.com/googleplay/android-developer/

---

# SESI 8 (Deck 56): Mini Project & Integrasi ALP

## Misi [hlm. 4]
- Sambung ke Backend ALP: ubah `EXPO_PUBLIC_API_URL`, ≥ 2 endpoint live (TanStack Query + Zustand), token di SecureStore, logout bersih.
- Alur tanpa crash: Auth Stack → Bottom Tabs → Detail/Modal → gesture/aksi; ≥ 1 fitur Maps **atau** Firestore; state loading/error/empty/refresh.
- Demo 5 menit + Q&A 2 menit; bukti `npm test` / expo-doctor; catat 3 perbaikan.

## Arsitektur omnichannel [hlm. 6]
| Lapis | Isi |
|---|---|
| Klien | Web MVP (ReactJS, BNIdirect Lite) + Mobile MVP (wondr Mini) |
| Koneksi & Auth | REST + Bearer JWT + SecureStore / HTTPS; kontrak JSON DTO; 401 & retry |
| Backend ALP | Spring Boot / Node.js / Go; auth, bisnis, validasi; synthetic fallback |
| Data & Cloud | PostgreSQL/MySQL + Firestore; data sintetis; audit log |

Lintas lapis: MASVS, UU PDP, POJK (nol PII), jest-expo.

## 3 langkah koneksi (15 menit) [hlm. 7]
1. Set URL di `.env` → `npx expo start -c`.
2. Cocokkan DTO (Swagger/Postman); buat mapper di `src/services/` (mis. `total_saldo` → `balance`).
3. Verifikasi login: JWT di SecureStore, header Bearer di Network Inspector, uji 401.

## Jalur jaringan [hlm. 8]
- **LAN/USB:** `adb reverse tcp:8080 tcp:8080`; emulator `http://10.0.2.2:<port>`; IP LAN (mis. `http://192.168.1.25:8080`); izinkan firewall.
- **Tunnel HTTPS:** `ngrok http 8080` / cloudflared; tembus AP Isolation; bebas masalah ATS iOS & cleartext Android.
- **Darurat:** Synthetic ALP Mock Gateway.

## Audit kesiapan [hlm. 9–10]
- Alur & navigasi: Auth→Tabs→Detail/Modal 10, gesture 10, Back pasca-logout 5.
- Backend & state: 2+ endpoint 10, Zustand & TanStack 10, loading/error/empty 5.
- UI & native: Flexbox/SafeArea/FlatList 10, Maps atau Firestore 10.
- Test/keamanan/demo: SecureStore + clear + sintetis 10, test + config + demo terstruktur 20.

## 5 kendala klasik [hlm. 11]
| ID | Kendala | Tingkat | Solusi | PIC |
|---|---|---|---|---|
| A-01 | Nama field JSON beda | Critical | Mapper di apiClient.js, jangan bongkar JSX | State/API |
| A-02 | 401/403 padahal login sukses | Critical | Cek prefix Bearer & nama field token | State/API |
| A-03 | HP tak bisa ke laptop backend | High | Tunnel HTTPS / adb reverse | Backend/QA |
| A-04 | HTTP diblokir / emulator tanpa GPS | Medium | Tunnel HTTPS + fallback Jakarta | Maps/Mobile |
| A-05 | Staging down jelang demo | High | Env fallback ke mock server | QA/Presenter |

**Golden Freeze:** 15 menit sebelum demo, stop fitur baru.

## Do & Don't [hlm. 12]
✅ 1 alur end-to-end mulus; kerja paralel; freeze; `npm test` ulang; video cadangan 60 detik.
❌ Upgrade SDK / rombak navigasi di jam terakhir; tombol palsu; data asli; baru tes mirroring saat dipanggil; satu orang presentasi sendirian.

## Jadwal (210 menit) [hlm. 14]
0:00–0:20 briefing → 0:20–1:35 Sprint 1 (75m) → 1:35–1:50 break + mirroring → 1:50–2:25 Sprint 2 (35m) → 2:25–3:15 demo (50m) → 3:15–3:30 refleksi & penutup.

## Peran squad 3–5 orang [hlm. 15]
Lead UI & Navigasi · Lead State & API · Lead Maps/Firestore · Lead QA & Presenter. Stand-up 3 menit tiap 25 menit; semua anggota harus paham arsitektur.

## Sprint [hlm. 17, 20]
- **Sprint 1:** 0–25 koneksi + login; 25–55 ≥ 2 endpoint + Maps/Firestore; 55–75 edge case (panggil mentor jika macet > 10 menit).
- **Sprint 2:** 0–15 smoke test (Login → Dashboard/refresh → Transfer → Maps/Firestore → Logout & Back), 0 RedBox; 15–20 freeze, `npm test`, expo-doctor, rekam backup; 20–35 gladi 5 menit.
- **Mirroring [hlm. 18]:** scrcpy (Android), QuickTime (iPhone + macOS), emulator; siapkan app di ≥ 2 HP.

## Presentasi [hlm. 21–22]
1 menit Masalah & nilai BNI → 3 menit Live Demo → 1 menit Arsitektur & kualitas.
Backup: 2 perangkat, Do Not Disturb, video 60 detik, tunjukkan spinner/retry jika lambat. Q&A: jelaskan SecureStore, `queryClient.clear()`, batas PII Firestore; jujur soal fitur belum selesai; bagi jawaban antar anggota.
> Demo rapi & jujur dengan 3 fitur inti lebih baik daripada 10 layar setengah jadi.

## Rubrik (100 poin) [hlm. 24]
| Kriteria | Standar | Bobot | Prioritas |
|---|---|---|---|
| Alur & Navigasi | Auth→Tabs→Detail/Modal + gesture, 0 RedBox | 25% | Critical |
| Backend ALP & State | 2+ endpoint, Query + Zustand, SecureStore & Retry | 25% | Critical |
| UX, Maps & Cloud | Ergonomis, Safe Area, Maps/Firestore | 20% | High |
| Test, Keamanan & Build | Sintetis, jest hijau, doctor, config valid | 15% | High |
| Demo & Respons | Pitch 5 menit, kompak, backlog jelas | 15% | Medium |

## Demo & action plan [hlm. 25–26]
Tunjukkan: Live API + pull-to-refresh; fitur native; logout bersih + test lulus; 3 action item.
- **P0 (wajib, minggu ini):** crash, kontrak API, SecureStore, Security Rules.
- **P1:** skeleton loading, validasi form, aksesibilitas.
- **P2:** TypeScript penuh, Biometrics/Passkeys, CI/CD EAS Workflows, Internal Track.

## Peta belajar lanjutan [hlm. 28]
**Bulan 1–3:** TypeScript ketat (DTO dari OpenAPI) · Expo Router · Reanimated & Skia · E2E Maestro.
**Bulan 4–6:** Biometrics & Passkeys (expo-local-authentication) · Native Firebase & FCM · Security hardening (SSL pinning, root/jailbreak detection) · CI/CD EAS Workflows + OTA EAS Update.

## Referensi & kontak [hlm. 29–30]
- https://docs.expo.dev/ · https://reactnavigation.org/docs/getting-started · https://tanstack.com/query · https://firebase.google.com/docs/firestore · https://mas.owasp.org/MASVS/
- Hacktiv8: www.hacktiv8.com · partners@hacktiv8.com · +62 21 8067 5787

---

# ⚠️ Catatan inkonsistensi & celah di slide
Bagian ini hasil pengecekan saat menyusun brain (bukan isi slide). Kode belum dijalankan.

1. **Test #1 (Sesi 7) tidak cocok dengan `BalanceCard` (Sesi 2):** test mencari label `"Sembunyikan saldo"` dan hanya memberi prop `balance`, padahal komponen Sesi 2 tidak punya `accessibilityLabel` dan butuh `visible`/`onToggle` dari luar. Path import juga beda (`components/BalanceCard` vs `components/molecules/BalanceCard`).
2. **Perintah instal test [55 hlm. 9]** tercetak menyatu (`jest-expo jestnpm install ...`); di bagian B sudah saya pisah jadi dua perintah.
3. **`limit(25)`** diwajibkan di risiko F-03, tetapi `subscribeUserGoals` di service final tidak memakainya.
4. **`createGoal` punya dua versi** (objek dengan `ownerId` + validasi vs `(ownerId, data)` tanpa validasi).
5. **HomeScreen Sesi 4** memakai `TransactionItem` tanpa baris import, dan `../theme/styles` (`ui`) tidak pernah ditunjukkan.
6. **Versi Node:** "20+" di target sesi [49 hlm. 4] vs "22+" di instalasi [hlm. 9].
7. **Nama file ≠ nama export:** QuickPinCheck.jsx → `QuickNoteBox`; usePrivacyMask.js → `usePrivacyGuard`; PromoBannerCard.jsx → `PromoBanner`; DoubleTapBalance.jsx → `DoubleTapCard`.
8. **Port berbeda memang konteksnya beda:** 3001 = Mock API Sesi 4; 8080 = Backend ALP Sesi 8.
9. **`appVersionSource: "remote"`** (eas.json) berarti versionCode dikelola EAS, jadi angka di app.json umumnya tidak dipakai (pengetahuan umum, cek dokumentasi EAS).
10. **Kode terpotong di slide:** App.js Lab 1, HomeScreen Sesi 2, SlideToConfirm (sisanya ditandai komentar, belum lengkap); QuickNoteBox, MainTabs, HomeScreen Sesi 4 (penutupnya saya lengkapi).
11. Sebagian kode di file ini **diringkas formatnya** (baris digabung, komentar/impor kecil dipangkas) tanpa maksud mengubah logika; `styles` sering tidak ditampilkan di slide.
