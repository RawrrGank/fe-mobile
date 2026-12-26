# Alur sesi login: dari tombol "Masuk" sampai brankas HP

Catatan belajar untuk pemula. Nomor baris mengacu pada kode per 23 Desember 2026 dan bisa bergeser saat kode berubah; kalau tidak cocok, cari nama fungsinya.

## 1. Masalah yang diselesaikan

Memori aplikasi hilang saat aplikasi ditutup. Kalau token login hanya ada di memori, pengguna harus login setiap kali membuka aplikasi. Jadi kita perlu:

1. **Mengingat** sesi selama aplikasi jalan.
2. **Menyimpan** sesi di tempat yang aman di HP.
3. **Mengembalikan** sesi saat aplikasi dibuka lagi.

## 2. Tiga file, tiga tanggung jawab

| File | Tanggung jawab | Analogi |
|---|---|---|
| `src/store/session-store.ts` | **Apa** datanya dan **kapan** berubah | Nasabah pemegang kartu |
| `src/lib/session-storage.ts` | **Aturan** menyimpan sesi login | Petugas khusus kartu |
| `src/lib/secure-storage.ts` | **Cara** menyimpan rahasia di HP | Brankas |

```
Layar ──► session-store ──persist──► session-storage ──► secure-storage ──► SecureStore
```

Prinsipnya disebut **separation of concerns**: tiap file punya satu alasan untuk berubah. Ganti aturan sesi, cukup ubah petugasnya. Ganti cara enkripsi, cukup ubah brankasnya. Layar tidak perlu tahu keduanya.

## 3. Alur login (data dikirim ke brankas)

### Langkah 1. Layar memanggil `login`

`src/app/(auth)/login.tsx` baris 81 (pemilik usaha) dan baris 59 (kasir):

```ts
const { user, tokens } = await auth.login({ identifier: email.trim(), password });
// ...
await login({ id: user.id, fullName: user.name, /* ... */ role: "OWNER" }, tokens);
router.replace(/* ... */);
```

Server memberi `tokens`, lalu layar menyerahkannya ke store. `await` berarti: jangan pindah halaman sebelum sesi selesai ditulis.

### Langkah 2. Store mengingat

`src/store/session-store.ts` baris 50 dan 55–58:

```ts
setSession: (token, user) => set((s) => { s.token = token; s.user = user; }),

login: async (user, token) => {
  verified = true;
  await get().setSession(token ?? null, { role: "OWNER", ...user });
},
```

- `set` mengubah state. `immer` membuat kita boleh menulis `s.token = token` seperti mengubah variabel biasa.
- `verified = true` artinya sesi ini baru saja datang dari server, jadi tidak perlu diperiksa ulang.

### Langkah 3. `persist` menyadap setiap `set`

`src/store/session-store.ts` baris 70–75:

```ts
{
  name: "wondr-auth-secure",
  storage: createJSONStorage(() => expoSecureAdapter),
  partialize: (s) => ({ token: s.token, user: s.user }),
  onRehydrateStorage: () => (s) => s?.setHasHydrated(true),
}
```

| Opsi | Artinya |
|---|---|
| `name` | Nama laci di brankas |
| `storage` | Siapa petugasnya. `createJSONStorage` mengubah objek menjadi teks |
| `partialize` | Hanya `token` dan `user` yang disimpan |
| `onRehydrateStorage` | Beri tanda setelah data lama selesai dibaca |

Kamu tidak menulis kode "simpan" sendiri. Setiap ada `set`, `persist` otomatis memanggil `setItem` milik petugas.

### Langkah 4. Petugas memeriksa aturan

`src/lib/session-storage.ts` baris 38–54:

```ts
setItem: async (name, value) => {
  registerSecureKey(name);                 // catat laci ini, supaya bisa dihapus saat logout
  if (!canRestoreSession) return;          // demo atau web: tidak disimpan
  const next = JSON.parse(value);
  try {
    if (next.state.token) {
      stored = true;
      await secureSet(name, JSON.stringify({ ...next, apiBaseUrl }));  // tempel alamat server
    } else if (stored) {
      stored = false;
      await secureRemove(name);            // token kosong = hapus isi laci
    }
  } catch {
    showBanner({ title: "Sesi tidak tersimpan", /* ... */ });
  }
},
```

Kenapa `apiBaseUrl` ikut disimpan? Supaya token server A tidak pernah dikirim ke server B.

### Langkah 5. Brankas menyimpan

`src/lib/secure-storage.ts` baris 13–18 dan 30–31:

```ts
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);            // tunggu giliran
  queue = run.catch(() => undefined);      // gagal satu tidak memacetkan antrean
  return run;
}

export const secureSet = (key: string, value: string) =>
  secureStoreAvailable ? enqueue(() => SecureStore.setItemAsync(key, value)) : Promise.resolve();
```

Antrean ini mencegah **race condition**: tanpa antrean, tulisan lama yang lambat bisa selesai setelah logout dan "menghidupkan" sesi lagi.

## 4. Alur buka aplikasi (data diambil kembali)

```
persist memanggil getItem → secureGet → cek alamat server → store terisi
→ hasHydrated = true → HydrationGate terbuka → restoreSession() → layar tujuan
```

### Membaca

`src/lib/session-storage.ts` baris 28–37:

```ts
getItem: async (name) => {
  registerSecureKey(name);
  if (!canRestoreSession) return null;
  const value = await secureGet(name);
  const saved = parse(value);
  if (value !== null && !saved) await secureRemove(name).catch(() => undefined);  // data rusak dibuang
  if (saved?.apiBaseUrl !== apiBaseUrl) return null;                              // beda server
  stored = true;
  return value;
},
```

### Menunggu

Membaca brankas butuh waktu. `src/components/hydration-gate.tsx` baris 10–22 menampilkan layar tunggu dulu:

```tsx
const hasHydrated = useAuthStore((s) => s.hasHydrated);
const storesReady = useAllHydrated();   // store lain, lihat src/store/hydration.ts
if (!hasHydrated || !storesReady) return <View>{/* spinner */}</View>;
return children;
```

Tanpa ini, pengguna yang sudah login akan melihat halaman Login berkedip.

### Memeriksa ke server

`src/app/_layout.tsx` baris 59 memanggil `restoreSession()`, yang ada di `src/store/session-store.ts` baris 93–132:

```ts
const tokens = await auth.refresh(refreshToken, controller.signal);   // tukar token lama
const profile = await auth.me(tokens.accessToken, controller.signal); // ambil profil terbaru
```

Data dari brankas **belum dipercaya**. Akun bisa saja sudah dinonaktifkan. Kalau server menolak, aplikasi logout. Kalau hanya internet yang mati, sesi tetap disimpan dan muncul tombol "Coba lagi".

Setelah lolos, `src/app/index.tsx` baris 15–24 membaca `user` lalu mengarahkan ke halaman kasir atau pemilik usaha.

## 5. Alur memakai token

Layar tidak memegang token sendiri. Ia memakai `withSession` (`src/store/session-store.ts` baris 136–193):

1. Jalankan permintaan dengan `accessToken`. Headernya dipasang di `src/services/http.ts` baris 41: `Authorization: Bearer ...`.
2. Kalau server menjawab **401** (kedaluwarsa), minta token baru dengan `refreshToken`.
3. Simpan token baru lewat `setSession`, yang otomatis masuk brankas (langkah 3–5).
4. Ulangi permintaan.

Kalau lima permintaan gagal bersamaan, refresh tetap hanya sekali (`refreshInFlight`).

## 6. Alur logout

`src/store/session-store.ts` baris 63–68:

```ts
logout: async () => {
  resetAccountData();          // kosongkan keranjang, outlet, cache, dll. (src/store/logout-reset.ts)
  await get().clearSession();  // token & user jadi null, persist menghapus laci sesi
  await clearSecureData();     // hapus semua laci terdaftar, termasuk draf pendaftaran
},
```

## 7. Cek pemahaman

1. Kenapa `persist` dipasang di store, bukan di `secure-storage`?
2. Apa yang terjadi kalau `partialize` dihapus?
3. Kenapa token dari brankas masih diperiksa ke server?
4. Apa risikonya kalau antrean di `secure-storage` dihapus?

<details>
<summary>Jawaban</summary>

1. `persist` perlu memperhatikan perubahan data, dan data ada di store. Brankas hanya tempat.
2. Semua state non-fungsi ikut tersimpan, termasuk `hasHydrated`. Boros dan bisa membuat tanda hidrasi salah.
3. Token bisa sudah dicabut atau akun dinonaktifkan sejak terakhir dibuka.
4. Tulisan lama bisa selesai setelah penghapusan, sehingga sesi muncul lagi setelah logout.
</details>

## 8. Latihan

Pasang `console.log("setItem", name)` di `setItem` (baris 38), lalu login dan logout. Hitung berapa kali terpanggil dan jelaskan sebabnya. **Jangan** mencetak `value`: isinya token. Hapus lognya setelah selesai.

Latihan ini butuh HP atau emulator dengan backend asli, karena di mode demo dan web tidak ada yang disimpan.
