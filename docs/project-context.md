# Wondr Merchant Mobile — Project Context

This is the portable, canonical context for AI assistants working on this repository. Read it before planning changes; inspect the linked source files for implementation details. This document describes the code as it exists, not intended or unimplemented behavior.

## Product and user flows

This Expo / React Native app is for Wondr merchants. The current app includes OWNER and CASHIER login, registration, merchant onboarding and application review/status flows, a home screen with payment activity, notifications and account settings, and the optional Kasir (POS) module with catalog, stock, cashier accounts, checkout, refunds, and sales reports.

The route groups and screens are under `src/app/`:

- `(auth)` and `register`: login (Pemilik and Kasir tabs), account details, OTP, password, and phone/KTP steps.
- `change-password`: change own password for both roles; cashiers with an initial password are redirected here first.
- `onboarding`: business details, address, category, photos, review, submission status, and revision flows.
- `(main)` (OWNER only): Home with a 7-day revenue chart, static and dynamic QRIS, transaction history/detail, `notifications`, `account`, and `pos/*` (activation, products, stock, categories, cashier accounts, POS orders, sales reports). `pos/_layout.tsx` blocks POS screens while the module is inactive.
- `kasir` (CASHIER, or OWNER while POS is active): catalog grid and cart, checkout, static QRIS, manual QRIS amount entry, order QR/status/receipt/refund, history with daily POS totals, and profile. Manual QR creation works for cashier accounts in demo mode. The production dynamic QR contract allows owner accounts only. Tablet widths show the cart beside the catalog.

Treat route files as the source of truth for the current UX. Do not assume a flow or screen exists just because it appears in an API document.

## Architecture

- **Navigation and screens:** Expo Router file-based routes in `src/app/`. Keep non-route components outside this directory.
- **Reusable UI:** `src/components/`, with shared atoms, molecules, organisms, and screen templates exported by `src/components/ui/index.ts`. Home, Register, and Onboarding expose feature-specific UI through their own component directories.
- **API services:** `src/services/` owns auth, onboarding, home, and HTTP behavior. Screens should use these services rather than calling endpoints directly.
- **Mocks:** `src/mocks/` provides mock service implementations. Services select mock or real implementations.
- **Client state:** Zustand stores in `src/store/` hold the session (with role), onboarding values, POS module status, and the Kasir cart in memory. Nothing is persisted; verify behavior in source before relying on it.
- **Shared types and helpers:** `src/types.ts`, `src/lib/`, `src/constants/`, and `src/theme/`.

## API and runtime behavior

- Endpoint contracts are documented in [`wondr_merchant_api_full.md`](wondr_merchant_api_full.md) and [`phase-2-mobile-api.md`](phase-2-mobile-api.md). Check the relevant contract before changing request or response handling; code and API docs may be at different stages.
- `src/services/http.ts` reads `useMock` and `apiBaseUrl` from Expo config `extra`. Set `EXPO_PUBLIC_USE_MOCK=true` for the demo, or set it to `false` with `EXPO_PUBLIC_API_BASE_URL` configured for real requests. Reload the app after editing `.env`.
- Home, payments, onboarding, notifications, account/analytics, POS catalog and stock, cashiers, orders, and reports use typed real and mock services. The POS mocks in `src/mocks/pos.ts` share one in-memory state so checkout, stock, refunds, and reports stay consistent during a demo session; the mock starts with POS inactive. The QRIS demo renders non-payment codes and can simulate a successful dynamic payment in memory. Register presents email verification and has real adapters for register and OTP, while the prototype flow remains mock-only pending an OTP sequence decision. The service layer marks backend-dependent work with `TODO(BE)`. Do not present TODOs, empty results, or mock behavior as production API capability.
- Push notifications (FCM), deep links from push, and settlement/outlet/voice screens are not implemented. The backend now provides a real settlement API (5x daily, simulated wondr account), onboarding bank-account validation, and a public pre-registration account + phone check (`POST /onboarding/bank-account/check`); the planned mobile work is described in [`settlement-handoff.md`](settlement-handoff.md) and is **not implemented yet**. Payment status screens poll every 3 seconds while open.
- Never put credentials, tokens, real merchant records, or other sensitive data in this document or fixtures.

## Development

- Package manager/setup instructions are in [`../README.md`](../README.md). Current scripts include `npm run start`, `npm run lint`, and `npm run typecheck`.
- Follow [`../AGENTS.md`](../AGENTS.md) for Expo, routing, native-project, and repository-specific implementation rules.
- The `expo` package major version is declared in `package.json`. Check the matching Expo documentation before changing Expo or React Native APIs; do not rely on remembered APIs.

## Keeping context accurate

When architecture, flows, API integration, or development commands change, update this document in the same change. Keep claims concise and link to source files instead of copying implementation details. Mark planned or incomplete behavior as such, and verify claims against the current code before using them in another AI chat.

For assistants that cannot access the repository, provide this file together with the relevant API document or source files. Repository documentation does not automatically synchronize memory with platforms that cannot read the repo.
