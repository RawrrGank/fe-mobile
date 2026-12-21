# Wondr Merchant Mobile — Project Context

This is the portable, canonical context for AI assistants working on this repository. Read it before planning changes; inspect the linked source files for implementation details. This document describes the code as it exists, not intended or unimplemented behavior.

## Product and user flows

This Expo / React Native app is for Wondr merchants. The current app includes OWNER and CASHIER login, registration, merchant onboarding and application review/status flows, a home screen with payment activity, notifications and account settings, and the optional Kasir (POS) module with catalog, stock, cashier accounts, checkout, refunds, and sales reports.

The route groups and screens are under `src/app/`:

- `(auth)` and `register`: login (Pemilik and Kasir tabs), OWNER password recovery by email OTP, bank-account and phone check, password creation, and registration OTP. The simulated phone update, KTP scan, and face check belong to the demo flow.
- `change-password`: change own password for both roles; cashiers with an initial password are redirected here first.
- `onboarding`: business details including the QRIS display name and monthly turnover, business address and coordinates (map picker, device location, or manual entry in step 8), owner's NIK and address, KTP/selfie and business photos, optional NPWP/NIB, review, status, and revision flows. The status screen (`onboarding/status.tsx`) shows the current status over a storefront scene whose color and window sign follow the status, then a timeline of API events plus the next stage, a copyable application number, uploaded files, and a logout confirmation.
- `(main)` (OWNER only): Home with a 7-day revenue chart, static and dynamic QRIS, transaction history/detail, `notifications`, `account`, manajemen outlet dengan OTP email, riwayat settlement per outlet, jadwal dan detail, serta `pos/*` (activation, products, stock, categories, cashier accounts, POS orders, sales reports). `pos/_layout.tsx` blocks POS screens while the module is inactive.
- `payment-voice` (Notifikasi Pembayaran): banner and sound settings with previews, opened from OWNER Account and Kasir Profile. When enabled in the foreground, the app announces new successful QRIS payments from the payment history for OWNER and from the account’s paid QRIS orders for CASHIER. Demo mode uses simulated payments. Preview and announcements use an Indonesian voice from the device.
- `kasir` (CASHIER, or OWNER while POS is active): catalog grid and cart, checkout, static QRIS, manual QRIS amount entry, order QR/status/receipt/refund, history with daily POS totals and independent WIB date and status filters, and profile. OWNER memilih outlet aktif sebelum checkout. Sesi CASHIER memakai outlet dari login dengan kode outlet. QR nominal CASHIER tersedia di demo. Kontrak real membatasi Terima Pembayaran ke OWNER. Tablet widths show the cart beside the catalog.

Treat route files as the source of truth for the current UX. Do not assume a flow or screen exists just because it appears in an API document.

## Architecture

- **Navigation and screens:** Expo Router file-based routes in `src/app/`. Keep non-route components outside this directory.
- **Reusable UI:** `src/components/`, with shared atoms, molecules, organisms, and screen templates exported by `src/components/ui/index.ts`. Home, Register, and Onboarding expose feature-specific UI through their own component directories.
- **API services:** `src/services/` owns auth, onboarding, home, and HTTP behavior. Screens should use these services rather than calling endpoints directly. Multipart uploads use `expo/fetch` with an Expo FileSystem file on native and a Blob on web.
- **Mocks:** `src/mocks/` provides mock service implementations. Services select mock or real implementations.
- **In-app banner:** `InAppBannerHost` (mounted once in `src/app/_layout.tsx`) shows a floating dark card below the top safe area; trigger it with `showBanner()` from `src/store/in-app-banner-store.ts`. It auto-hides after 5 seconds and can be closed or swiped up. New QRIS payments trigger it (demo simulation, or the foreground payment poll in real mode, every second with backoff on errors and `Retry-After` on 429) unless the banner switch in Notifikasi Pembayaran is off; the setting lasts until app reload.
- **Client state:** Zustand stores in `src/store/` hold the session (with role), onboarding values, POS module status, and the Kasir cart in memory. Pilihan filter OWNER dan outlet transaksi memakai Zustand dalam memori. Kode outlet terakhir CASHIER disimpan di perangkat tanpa kredensial atau token.
- **Shared types and helpers:** `src/types.ts`, `src/lib/`, `src/constants/`, and `src/theme/`.

## API and runtime behavior

- In the POS catalog, OWNER can select and preview up to three JPG/PNG photos of up to 2 MB each when adding or editing a product, or manage photos from the product detail. The form saves the product before sending photo changes. The product list and the cashier grid use the first available photo as the thumbnail.

- Endpoint contracts are documented in [`apidog/wondr-merchant-api.md`](apidog/wondr-merchant-api.md) and [`phase-2-mobile-api.md`](phase-2-mobile-api.md). Check the relevant contract before changing request or response handling; code and API docs may be at different stages.
- `src/services/http.ts` reads `useMock` and `apiBaseUrl` from Expo config `extra`, with Expo public environment variables as a fallback for bundles where the manifest is unavailable. Set `EXPO_PUBLIC_USE_MOCK=true` for the demo, or set it to `false` with `EXPO_PUBLIC_API_BASE_URL` configured for real requests. Reload the app after editing `.env`.
- Stock is per outlet since backend M10 / PRD v2.3 (catalog and prices stay per merchant). The mobile app has not been updated yet; see [`stock-per-outlet-handoff.md`](stock-per-outlet-handoff.md) before touching product or stock screens.
- Home, payments, onboarding, notifications, account/analytics, POS catalog and stock, cashiers, orders, and reports use typed real and mock services. The POS mocks in `src/mocks/pos.ts` share one in-memory state so checkout, stock, refunds, and reports stay consistent during a demo session; the mock starts with POS inactive. The QRIS demo renders non-payment codes. OWNER can simulate a static payment from the QRIS screen; it appears in the outlet’s payment history and inbox and uses the foreground banner and sound settings. The demo can also simulate successful dynamic payments. Live registration checks the settlement account and registered phone before creating the OWNER account and sending an email OTP. After verification, the owner signs in to continue the application. Drafts save mapped fields per step and resume after login. Submit checks the completeness endpoint and obtains two consents. Documents use the OS camera, gallery or PDF picker and are previewed through signed URLs. The service layer marks backend-dependent work with `TODO(BE)`. Do not present TODOs, empty results, or mock behavior as production API capability.
- Android FCM token registration and notification-tap routing are wired behind configuration. Device testing requires Firebase, a backend token registration endpoint and matching push payload, and a new APK. With the current in-memory session, a tap from a cold start opens the destination after the recipient signs in. Payment status screens poll every 3 seconds while open. See [EAS testing](eas-testing.md) for setup.
- Application notifications open the status screen and keep it visible after approval. The status screen still opens Home automatically when approval is detected during onboarding.
- Home, Mutasi, Transaksi POS, Laporan Penjualan, Akun Kasir, dan Settlement memakai filter outlet yang sama. “Semua outlet” tidak mengirim `outletId`. QRIS statis dapat dibuka untuk outlet nonaktif, sedangkan pembuatan QR dinamis dan checkout memerlukan outlet aktif.
- Layar settlement menunjukkan status, alasan gagal, periode WIB, transaksi yang dicakup, dan rekening historis termasking. Jadwal agregat memakai `byOutlet` untuk rekening tujuan. Adapter demo memodelkan rekening Kemang yang sempat nonaktif agar status gagal dan pencairan ulang dapat diuji.
- [Service outlet](../src/services/outlets.ts) memakai API M9 backend untuk daftar, detail, rekening eligible, riwayat, dan perubahan dua langkah dengan OTP. [Handoff Multi Outlet](multi-outlet-handoff.md) memakai ekspor kontrak terbaru dan mencatat prasyarat backfill. Voice preferences last until app reload.
- Never put credentials, tokens, real merchant records, or other sensitive data in this document or fixtures.

## Development

- Package manager/setup instructions are in [`../README.md`](../README.md). Current scripts include `npm run start`, `npm run lint`, and `npm run typecheck`.
- Follow [`../AGENTS.md`](../AGENTS.md) for Expo, routing, native-project, and repository-specific implementation rules.
- The `expo` package major version is declared in `package.json`. Check the matching Expo documentation before changing Expo or React Native APIs; do not rely on remembered APIs.

## Keeping context accurate

When architecture, flows, API integration, or development commands change, update this document in the same change. Keep claims concise and link to source files instead of copying implementation details. Mark planned or incomplete behavior as such, and verify claims against the current code before using them in another AI chat.

For assistants that cannot access the repository, provide this file together with the relevant API document or source files. Repository documentation does not automatically synchronize memory with platforms that cannot read the repo.
