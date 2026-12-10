# Wondr Merchant Mobile — Project Context

This is the portable, canonical context for AI assistants working on this repository. Read it before planning changes; inspect the linked source files for implementation details. This document describes the code as it exists, not intended or unimplemented behavior.

## Product and user flows

This Expo / React Native app is for Wondr merchants. The current app includes account login and registration, merchant onboarding and application review/status flows, and a main home screen with payment activity.

The route groups and screens are under `src/app/`:

- `(auth)` and `register`: login, account details, OTP, password, and phone/KTP steps.
- `onboarding`: business details, address, category, photos, review, submission status, and revision flows.
- `(main)`: authenticated app screens, including `home`.

Treat route files as the source of truth for the current UX. Do not assume a flow or screen exists just because it appears in an API document.

## Architecture

- **Navigation and screens:** Expo Router file-based routes in `src/app/`. Keep non-route components outside this directory.
- **Reusable UI:** `src/components/`, with shared primitives in `src/components/ui/`.
- **API services:** `src/services/` owns auth, onboarding, home, and HTTP behavior. Screens should use these services rather than calling endpoints directly.
- **Mocks:** `src/mocks/` provides mock service implementations. Services select mock or real implementations.
- **Client state:** Zustand stores in `src/store/`; current session and onboarding values are held in app state. Verify persistence behavior in source before relying on it.
- **Shared types and helpers:** `src/types.ts`, `src/lib/`, `src/constants/`, and `src/theme/`.

## API and runtime behavior

- Endpoint contracts are documented in [`wondr_merchant_api_full.md`](wondr_merchant_api_full.md) and [`phase-2-mobile-api.md`](phase-2-mobile-api.md). Check the relevant contract before changing request or response handling; code and API docs may be at different stages.
- `src/services/http.ts` reads `useMock` and `apiBaseUrl` from Expo config `extra`. Set `EXPO_PUBLIC_USE_MOCK=true` for the demo, or set it to `false` with `EXPO_PUBLIC_API_BASE_URL` configured for real requests. Reload the app after editing `.env`.
- Home and onboarding use typed real and mock services. Register has real adapters for register and OTP, while the prototype flow remains mock-only pending an OTP sequence and channel decision. The service layer marks backend-dependent work with `TODO(BE)`. Do not present TODOs, empty results, or mock behavior as production API capability.
- Never put credentials, tokens, real merchant records, or other sensitive data in this document or fixtures.

## Development

- Package manager/setup instructions are in [`../README.md`](../README.md). Current scripts include `npm run start`, `npm run lint`, and `npm run typecheck`.
- Follow [`../AGENTS.md`](../AGENTS.md) for Expo, routing, native-project, and repository-specific implementation rules.
- The `expo` package major version is declared in `package.json`. Check the matching Expo documentation before changing Expo or React Native APIs; do not rely on remembered APIs.

## Keeping context accurate

When architecture, flows, API integration, or development commands change, update this document in the same change. Keep claims concise and link to source files instead of copying implementation details. Mark planned or incomplete behavior as such, and verify claims against the current code before using them in another AI chat.

For assistants that cannot access the repository, provide this file together with the relevant API document or source files. Repository documentation does not automatically synchronize memory with platforms that cannot read the repo.
