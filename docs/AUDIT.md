# Audit: Nexin EV (Expo) vs blueprint

8 Dec 2026 · branch `cleanup` @ `559ba22` · read-only audit, no code changed.

The blueprint block in the request was the empty placeholder, so this audit compares the
project against what the repo itself defines as the blueprint: `docs/BLUEPRINT.md` (sections 2–7) and
`AGENTS.md` (architecture, folder layout and naming rules). Where they disagree, both are quoted.

---

## 1. Summary

- The app is already built the way the blueprint describes: Expo SDK 58, Expo Router with typed routes,
  four guarded route groups, thin route files, feature folders (`api/ hooks/ types/ constants/
utils/ screens/ components/ index.ts`), a flat `src/core`, and an `App*` UI kit with theme tokens.
  This is a gap-closing job, not a restructure.
- Health: `tsc --noEmit` has 0 errors, and `expo lint` has 0 errors and 2 warnings (both in `src/core/log.ts`). Code quality is
  high: 0 `any`, 0 `console.*` outside the logger, 0 hard-coded hex colours outside the theme
  and brand files, and 0 cross-feature deep imports. 406 source files (34k lines), 91 test files.
- **Biggest problem:** the logger is switched off. `src/core/log.ts:21` has the `console` call
  commented out (commit `6ebb227`), so no warn or error is ever printed. With no Sentry either,
  failures in the field leave no trace.
- **Biggest missing feature:** fleet mode F3–F7 (Home, Sessions, Invoice, Profile, Edit Profile).
  Fleet Home is only a placeholder with a Log out button, and 6 fleet endpoints are not defined. It is hidden for
  Nexin (`brand.features.fleet: false`).
- **Gaps against the blueprint:** three charging routes are named differently, `/profile` has two
  routes, there are no per-screen offline states (only a global blocking overlay), no Sentry, no
  Razorpay release config (ProGuard / iOS UPI schemes), and the old Nexin app's
  `NEXIN_AUTH_SESSION` is not migrated.
- No security issue rated high was found. Tokens are in SecureStore, `.env`, keystore and Firebase
  files are gitignored and not tracked, and secrets are redacted in logs.

---

## 2. Current stack vs blueprint

| Area             | Current                                                                                  | Blueprint                                                           | Action                                |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| Expo / RN / TS   | Expo `~58.0.26`, RN `0.88.1`, React `19.3.0`, TS `~6.0.3`, `strict: true`                | Latest Expo, TS strict                                              | keep                                  |
| Dev build        | No `expo-dev-client`; `npm start` = `expo start --go`; native via `expo run:*`           | §5: "expo-dev-client from day one". AGENTS.md: "no expo-dev-client" | decide (open question 2)              |
| Navigation       | Expo Router, typed routes, groups `(auth) (setup) (app) (fleet)` + nested `(fleet-auth)` | Expo Router, typed routes, protected groups                         | keep; rename 3 routes (§6 P8)         |
| HTTP             | One axios client `src/core/api.ts:236`, 401 refresh queue, `x-client-token`              | Same                                                                | keep                                  |
| Endpoints        | `src/core/endpoints.ts` only                                                             | Same                                                                | keep; add fleet endpoints             |
| Server data      | `useRequest` / `useAction` / `useSessionData` (`src/core/request.ts`)                    | Same                                                                | keep                                  |
| Session state    | Contexts: Auth, Fleet, ClientConfig, Socket, RunningSessions                             | Auth, Fleet, ClientConfig contexts                                  | keep                                  |
| Client state     | Zustand token store `src/core/session.ts`                                                | Zustand token store + filters                                       | keep                                  |
| Token storage    | expo-secure-store                                                                        | expo-secure-store                                                   | keep                                  |
| Other storage    | react-native-mmkv (AsyncStorage fallback in Expo Go)                                     | MMKV or AsyncStorage                                                | keep                                  |
| Forms            | react-hook-form + zod (8 forms)                                                          | Same                                                                | keep                                  |
| Realtime         | socket.io-client, `src/core/socket.ts` + `charging/hooks/useSocket.tsx`                  | Same                                                                | keep                                  |
| Maps             | react-native-maps + supercluster                                                         | Same                                                                | keep                                  |
| QR               | expo-camera                                                                              | Same                                                                | keep                                  |
| Push             | @react-native-firebase/messaging + expo-notifications                                    | Same                                                                | keep                                  |
| Payments         | react-native-razorpay (lazy `require`, `src/core/payments.ts:52`)                        | Same + ProGuard rules + iOS UPI query schemes plugin                | refactor: add config (not found)      |
| PDF              | expo-file-system + expo-sharing                                                          | Same                                                                | keep                                  |
| Network          | NetInfo; global blocking `AppOfflineScreen`                                              | NetInfo, non-blocking banner + per-screen offline states            | refactor (open question 7)            |
| Toasts           | sonner-native via `src/shared/utils/toast.ts` only                                       | sonner-native or burnt                                              | keep                                  |
| Sheets / dialogs | @gorhom/bottom-sheet → `AppSheet`; `AppDialog`                                           | One Sheet + one Dialog primitive                                    | keep                                  |
| App update       | expo-in-app-updates (Play / App Store)                                                   | expo-application + backend `minVersion`                             | keep (deliberate deviation, PROGRESS) |
| Keep awake       | expo-keep-awake in `useActiveSession.ts:26`                                              | Same                                                                | keep                                  |
| Fonts            | expo-font, brand `.otf` files (`src/shared/theme/fonts.ts`)                              | expo-font, Inter                                                    | keep                                  |
| Icons / SVG      | lucide-react-native (90 files), react-native-svg                                         | Same                                                                | keep                                  |
| Crash reporting  | **not found**                                                                            | @sentry/react-native                                                | add                                   |
| Logging          | `src/core/log.ts` with redaction, **output commented out**                               | `log.ts`, strip console in release                                  | fix                                   |
| Tests            | Jest + RNTL, 91 files, `AppProviders` / `renderRouter` helpers                           | Jest for pure logic + flows; Maestro for happy path                 | keep; Maestro not found               |

### Dependencies (package.json)

KEEP = matches the blueprint or is needed by a kept library. REMOVE = no import found in `src/`,
`app.config.ts`, `plugins/`, `brand/` or `index.ts`.

| Group           | Package                                                                                       | Mark                                                                |
| --------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Navigation      | expo-router, expo-linking                                                                     | KEEP                                                                |
| Navigation      | react-native-screens, react-native-safe-area-context, react-native-gesture-handler            | KEEP (router peers; gesture handler used in root layout)            |
| Data / API      | axios, socket.io-client, @react-native-community/netinfo                                      | KEEP                                                                |
| State           | zustand                                                                                       | KEEP                                                                |
| Storage         | expo-secure-store, react-native-mmkv, react-native-nitro-modules                              | KEEP (nitro is MMKV v4's peer)                                      |
| Storage         | @react-native-async-storage/async-storage                                                     | KEEP (Expo Go fallback + legacy migration, `src/core/storage.ts`)   |
| Forms           | react-hook-form, @hookform/resolvers, zod                                                     | KEEP                                                                |
| UI / toasts     | sonner-native, @gorhom/bottom-sheet, react-native-reanimated, react-native-worklets           | KEEP                                                                |
| UI / toasts     | expo-image, expo-haptics, expo-blur, expo-glass-effect, expo-status-bar, expo-splash-screen   | KEEP (each imported)                                                |
| UI / toasts     | expo-system-ui                                                                                | KEEP (no import; Expo needs it for `userInterfaceStyle` on Android) |
| UI / toasts     | **@expo/ui**                                                                                  | REMOVE (0 imports)                                                  |
| Icons           | lucide-react-native, react-native-svg                                                         | KEEP                                                                |
| Icons           | **expo-symbols**                                                                              | REMOVE (0 imports)                                                  |
| Fonts           | expo-font                                                                                     | KEEP                                                                |
| Maps / location | react-native-maps, supercluster, expo-location                                                | KEEP                                                                |
| Native features | expo-camera, expo-notifications, @react-native-firebase/app, @react-native-firebase/messaging | KEEP                                                                |
| Native features | react-native-razorpay, expo-file-system, expo-sharing, expo-keep-awake                        | KEEP                                                                |
| Native features | expo-in-app-updates, expo-application, expo-clipboard, expo-web-browser, expo-constants       | KEEP                                                                |
| Build           | expo, expo-build-properties                                                                   | KEEP                                                                |
| Other           | **expo-device**                                                                               | REMOVE (0 imports)                                                  |
| Other           | **react-native-web, react-dom**                                                               | REMOVE (`platforms: ['ios','android']` in app.config.ts; 0 imports) |
| Missing         | @sentry/react-native                                                                          | ADD (blueprint §5, Phase 9)                                         |
| Dev             | jest, jest-expo, @testing-library/react-native, test-renderer, @types/*, typescript           | KEEP                                                                |
| Dev             | eslint, eslint-config-expo, eslint-config-prettier, prettier                                  | KEEP                                                                |
| Dev             | tsx (loads `brand/*.ts` in app.config.ts), babel-plugin-transform-remove-console              | KEEP                                                                |

### Other project basics

- **Path aliases:** `@/*` → `./src/*` and `@brand/*` → `./brand/*` in `tsconfig.json` and the
  Jest `moduleNameMapper`. Babel has no alias plugin; `babel-preset-expo` reads tsconfig paths.
  Set up and working (tsc passes).
- **Docs present:** `AGENTS.md` (CLAUDE.md points to it), `README.md`, and `docs/` BLUEPRINT,
  DESIGN, HANDOFF, HOW_THIS_APP_WORKS, OPEN_QUESTIONS (47 entries), PROGRESS, SIMULATOR_CHECKLIST,
  WHITE_LABEL, screen-audit. **`docs/SPEC.md`: not found.**
- **Git:** branch `cleanup`, working tree clean. 11 local branches (`main`, `cleanup`, `feat/*`
  ×9), 16 remote branches. The last 10 commits use Conventional Commits (`feat:`, `fix(scope):`,
  `chore(scope):`). Problems: `d9f7384` packs three changes into a 193-character subject, and
  the four newest (`feat: enhance …`) are vague about what changed.
- **Other repo contents:** `example/` (Expo starter template, gitignored, excluded from tsc and Jest),
  `plugins/` (3 config plugins), `scripts/` (brand and release checks), `brand/` (the per-client layer).

---

## 3. Folder structure

### 3.1 Current tree (skipping node_modules, .expo, android, ios, example, image/font assets)

```text
app.config.ts  babel.config.js  eslint.config.js  eas.json  index.ts  jest.setup.ts
brand/         brand.config.ts  env.ts  schema.ts  map-style.json  lib/contrast.ts
               firebase/ (gitignored)  fonts/*.otf  assets/
plugins/       withFirebaseIosOnly.ts  withIosReleaseEnv.ts  withReleaseSigning.ts
scripts/       brand-check.ts  release-check.ts  release-check-ios.ts  testflight-ios.ts  lib/*
src/
  app/
    _layout.tsx  index.tsx
    (auth)/      _layout.tsx  login.tsx  onboarding.tsx  otp.tsx
      (fleet-auth)/  _layout.tsx  fleet-login.tsx  fleet-otp.tsx
    (setup)/     _layout.tsx  permissions.tsx  profile.tsx  vehicle.tsx
    (app)/       _layout.tsx  auto-charge.tsx  charging-summary.tsx  favorites.tsx
                 notifications.tsx  scan.tsx
      (tabs)/    _layout.tsx  home.tsx  stations.tsx  scanner.tsx  wallet.tsx  profile.tsx
      charging/  history.tsx  [sessionId]/index.tsx  [sessionId]/summary.tsx
      invoice/[id].tsx   profile/edit.tsx   station/[stationId].tsx
      vehicles/  index.tsx  add.tsx  [vehicleId]/edit.tsx
      wallet/    add.tsx  history.tsx
    (fleet)/     _layout.tsx  fleet/index.tsx
    dev/         cookie-check.tsx  ui.tsx
  core/          api.ts config.ts endpoints.ts log.ts maps.ts network.ts payments.ts
                 permissions.ts request.ts session.ts socket.ts storage.ts
  shared/
    assets/images.ts
    components/  App*.tsx (39) + connectors/ (8 SVG + AppConnectorIcon + types) + index.ts
    theme/       ThemeProvider.tsx color.ts fonts.ts palette.ts tokens.ts index.ts
    utils/       debounce haptics keyboard money motion regNo sessionStatus statusBar toast
  types/assets.d.ts
  features/
    app-update/    api components constants hooks types index.ts
    auth/          api components(10) constants hooks(11) screens(7) types utils(3) index.ts
    charging/      api components(24) constants(2) hooks(16) screens(5) types utils(7) index.ts
    client-config/ api components constants hooks types utils index.ts
    dev/           screens(2) utils index.ts
    fleet/         api constants hooks types index.ts
    history/       api components(2) constants hooks(3) screens(2) types utils(2) index.ts
    home/          components(2) constants screens(FleetHomeScreen) index.ts
    notifications/ api components(3) constants(2) hooks(2) screens types utils(3) index.ts
    profile/       api components(5) constants hooks(5) screens(2) types utils(3) index.ts
    setup/         api components(4) constants hooks(3) screens(3) types utils index.ts
    stations/      api components(25) constants hooks(19) screens(4) types utils(13) index.ts
    vehicles/      api components(8) constants hooks(4) screens(3) types utils(2) index.ts
    wallet/        api components(9) constants hooks(4) screens(3) types utils(2) index.ts
tests/           <area>/*.test.ts(x) (91 files), helpers/, fixtures/
```

### 3.2 Where things live

| Thing      | Location                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Routes     | `src/app/**` (thin; the largest is `src/app/_layout.tsx`, 97 lines, providers + boot gate)                                                                                                                                           |
| Screens    | `src/features/<f>/screens/*Screen.tsx`                                                                                                                                                                                               |
| Components | Shared: `src/shared/components/App*.tsx`. Feature: `src/features/<f>/components/`                                                                                                                                                    |
| API calls  | `src/features/<f>/api/<f>.api.ts` (one exception: `src/features/dev/screens/CookieCheckScreen.tsx:80,100`, a dev tool)                                                                                                               |
| Hooks      | `src/features/<f>/hooks/useX.ts(x)`, one per file                                                                                                                                                                                    |
| Types      | `src/features/<f>/types/<f>.types.ts`                                                                                                                                                                                                |
| Theme      | `src/shared/theme/` + brand values in `brand/brand.config.ts`                                                                                                                                                                        |
| Context    | Provider in its hook file: `auth/hooks/useAuth.tsx`, `fleet/hooks/useFleet.tsx`, `client-config/hooks/useClientConfig.tsx`, `charging/hooks/useSocket.tsx`, `charging/hooks/useRunningSessions.tsx`; `ThemeProvider` in shared/theme |
| Navigation | Expo Router files; guards in `auth/components/GuardedStack.tsx` → `auth/hooks/useRouteGuard.ts` → `auth/utils/authFlow.ts`; tabs in `home/components/MainTabs.tsx`                                                                   |

The code is **organised by feature**.

### 3.3 Proposed tree (blueprint format) and file mapping

The proposed tree is the current tree with these changes:

```text
src/app/
  (auth)/        onboarding login otp  fleet-login fleet-otp      # (fleet-auth) group: keep or flatten, see Q3
  (setup)/       profile vehicle permissions                       # /profile clash, see Q4
  (app)/
    (tabs)/      home stations scanner wallet profile
    charging/    summary.tsx  history.tsx  auto-charge.tsx  [sessionId]/index.tsx  [sessionId]/complete.tsx
    ...unchanged...
  (fleet)/fleet/ index.tsx  sessions.tsx  invoice/[id].tsx  profile.tsx  profile-edit.tsx   # new F4–F7
src/features/fleet/  + screens/ components/ hooks/ for F3–F7       # FleetHomeScreen moves here
```

**Every existing file not listed below keeps its path.** That covers all of `src/core`,
`src/shared`, `brand/`, `plugins/`, `scripts/`, `tests/` and every feature file not named here.

| Old path                                         | New path                                                                        | Why                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------- | ----------------------------------------- |
| `src/app/(app)/charging-summary.tsx`             | `src/app/(app)/charging/summary.tsx`                                            | Blueprint §3 / §6                         |
| `src/app/(app)/charging/[sessionId]/summary.tsx` | `src/app/(app)/charging/[sessionId]/complete.tsx`                               | Blueprint §3                              |
| `src/app/(app)/auto-charge.tsx`                  | `src/app/(app)/charging/auto-charge.tsx`                                        | Blueprint §3                              |
| `src/app/(auth)/(fleet-auth)/fleet-login.tsx`    | unchanged, or `src/app/(auth)/fleet-login.tsx` (Q3)                             | Blueprint shows flat `(auth)`             |
| `src/app/(auth)/(fleet-auth)/fleet-otp.tsx`      | unchanged, or `src/app/(auth)/fleet-otp.tsx` (Q3)                               | Same                                      |
| `src/app/(auth)/(fleet-auth)/_layout.tsx`        | removed if flattened (guard moves into `authFlow.ts`)                           | Same                                      |
| `src/features/home/screens/FleetHomeScreen.tsx`  | `src/features/fleet/screens/FleetHomeScreen.tsx`                                | Fleet logic belongs to the fleet feature  |
| `src/features/setup/api/setup.api.ts`            | fold into `src/features/profile/api/profile.api.ts` (`update`)                  | Same `PUT /profile`, duplicated           |
| `src/features/app-update/api/appUpdate.api.ts`   | `src/features/app-update/utils/store.ts` (optional)                             | Native module wrapper, not a network call |
| —                                                | `src/app/(fleet)/fleet/{sessions,profile,profile-edit}.tsx`, `invoice/[id].tsx` | New (F4–F7)                               |

The features already match the requested grouping: auth, setup (first run), stations
(home/map, list, details, favourites), charging (scan → summary → session → complete, auto
charge), history (history + invoice), wallet, vehicles, profile, notifications, fleet,
client-config and app-update. `home` holds only the tab bar.

---

## 4. Screen list (app flow)

States: L = loading skeleton, E = error with Retry, M = empty state. "—" = not applicable (form or static screen).

| #   | Screen (file)                          | Route                                          | What it does                                                                                  | API calls                                                                                                                          | States                                       |
| --- | -------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1   | StartRedirect + BootErrorScreen (auth) | `/`                                            | Boot: load config + session, redirect to onboarding / login / setup step / home / fleet       | GET /client/info, GET /auth/user-by-token or GET /fleet/get-by-token                                                               | Native splash + overlay; E (BootErrorScreen) |
| 2   | OnboardingScreen (auth)                | `/onboarding`                                  | 3 slides, Skip / Get Started → Login                                                          | none                                                                                                                               | —                                            |
| 3   | LoginScreen (auth)                     | `/login`                                       | Phone or email (by `loginType`), fleet link (by flag), legal links                            | POST /auth/app/login                                                                                                               | — (field errors, toast)                      |
| 4   | OtpScreen (auth)                       | `/otp?type&value`                              | 4-digit OTP, resend timer, verify                                                             | POST /auth/app/verify, GET /auth/user-by-token, POST /auth/app/login (resend)                                                      | —                                            |
| 5   | FleetLoginScreen (auth)                | `/fleet-login`                                 | Fleet ID + phone                                                                              | POST /fleet/login                                                                                                                  | —                                            |
| 6   | FleetOtpScreen (auth)                  | `/fleet-otp?fleetId&contact&driverId`          | Fleet OTP                                                                                     | POST /fleet/verify-otp, POST /fleet/resend-otp, GET /fleet/get-by-token                                                            | —                                            |
| 7   | ProfileSetupScreen (setup)             | `/(setup)/profile`                             | Name + terms                                                                                  | PUT /profile                                                                                                                       | —                                            |
| 8   | VehicleSetupScreen (setup)             | `/vehicle`                                     | Brand → model → capacity → details wizard, Skip                                               | GET /vehicle/brand, /vehicle/model/:id, /vehicle/capacity/:id, POST /vehicle                                                       | L, E, M (in `VehicleFormBody`)               |
| 9   | PermissionsScreen (setup)              | `/permissions`                                 | Location + notification rows, Continue                                                        | PUT /auth/fcm (after grant)                                                                                                        | —                                            |
| 10  | MapScreen (stations)                   | `/home` (tab)                                  | Clustered map, filters, nearby sheet, locate, resume-charging bar                             | GET /station/locations, GET /station (nearby), GET /device-transactions/running-transaction (provider)                             | Locating view; E (toast + `MapUnavailable`)  |
| 11  | StationsScreen (stations)              | `/stations?focus` (tab)                        | Search, infinite list, favourite toggle                                                       | GET /station, GET /station/favourites/all, POST /station/favourites/:id                                                            | L, E, M                                      |
| 12  | (Scan tab)                             | `/scanner` (tab, never shown)                  | Tab button pushes `/scan`                                                                     | none                                                                                                                               | —                                            |
| 13  | WalletScreen (wallet)                  | `/wallet` (tab)                                | Balance, latest transactions                                                                  | GET /auth/user-by-token, GET /transactions                                                                                         | L, E, M                                      |
| 14  | ProfileScreen (profile)                | `/(app)/(tabs)/profile` (tab)                  | Account hero, stats rows, notifications toggle, support, logout, delete                       | GET /profile, POST /auth/logout, (DELETE /profile behind `DELETE_ACCOUNT_API_ENABLED=false`)                                       | L (row skeletons), E                         |
| 15  | StationDetailsScreen (stations)        | `/station/[stationId]`                         | Hero, info, directions, call, share, chargers / connectors                                    | GET /station/:id, GET /station/favourites/all, POST /station/favourites/:id                                                        | L, E, M                                      |
| 16  | QrScannerScreen (charging)             | `/scan`                                        | Camera permission, scan, parse, invalid QR card                                               | none                                                                                                                               | Permission views; invalid-QR card            |
| 17  | ChargingSummaryScreen (charging)       | `/charging-summary?chargerId&connectorId&from` | Amount / kWh / battery tabs, estimate, vehicle picker, balance check, start + preparing sheet | GET /station/charger/:id, GET /vehicle, GET /auth/user-by-token, POST /ocpp/start/:id; socket `join`, `status`, `StartTransaction` | L, E, M                                      |
| 18  | ActiveChargingScreen (charging)        | `/charging/[sessionId]`                        | Live ring, stats, timer, stop, auto-charge sheet                                              | GET /device-transactions/running/:id (focus, poll, socket), POST /ocpp/stop/:id, GET /vehicle, PUT /vehicle/:id?type=Charging      | L, E                                         |
| 19  | SessionSummaryScreen (charging)        | `/charging/[sessionId]/summary`                | Charging complete, totals, receipt download                                                   | GET /device-transactions/running/:id, GET /invoice/:id (PDF)                                                                       | L, E, M                                      |
| 20  | AutoChargeVehicleScreen (charging)     | `/auto-charge?macId`                           | Brand / model pickers, reg no, max amount                                                     | GET /vehicle/brand, /vehicle/model/:id, GET /vehicle, PUT /vehicle/:id?type=Charging                                               | E (pickers)                                  |
| 21  | ChargingHistoryScreen (history)        | `/charging/history?filter`                     | All / completed / active tabs                                                                 | GET /device-transactions                                                                                                           | L, E, M                                      |
| 22  | InvoiceScreen (history)                | `/invoice/[id]`                                | Invoice sections, PDF download + share                                                        | GET /invoice/summary/:id, GET /invoice/:id                                                                                         | L, E                                         |
| 23  | WalletHistoryScreen (wallet)           | `/wallet/history`                              | All / credit / debit, infinite scroll                                                         | GET /transactions                                                                                                                  | L, E, M                                      |
| 24  | AddMoneyScreen (wallet)                | `/wallet/add?amount&source`                    | Amount, quick picks, coupons, Razorpay, result sheet                                          | GET /coupon, POST /payment, POST /payment/verify, GET /auth/user-by-token                                                          | L, E (coupons)                               |
| 25  | MyVehiclesScreen (vehicles)            | `/vehicles`                                    | Vehicle cards, primary, auto-charge toggle, delete                                            | GET /vehicle, PATCH /vehicle/:id, PATCH /vehicle/primary/:id, DELETE /vehicle/:id                                                  | L, E, M                                      |
| 26  | AddVehicleScreen (vehicles)            | `/vehicles/add`                                | Same wizard as #8, no Skip                                                                    | as #8                                                                                                                              | L, E, M (in `VehicleFormBody`)               |
| 27  | EditVehicleScreen (vehicles)           | `/vehicles/[vehicleId]/edit`                   | Wizard prefilled by id, unsaved-changes guard                                                 | GET /vehicle, brand/model/capacity, PUT /vehicle/:id                                                                               | L, E, M                                      |
| 28  | EditProfileScreen (profile)            | `/profile/edit`                                | Name, email, phone, GST; contact OTP; unsaved-changes guard                                   | POST /profile/send-otp, POST /profile/verify-otp, PUT /profile, GET /auth/user-by-token                                            | E                                            |
| 29  | FavouriteSpotsScreen (stations)        | `/favorites`                                   | Search, list, unfavourite                                                                     | GET /station/favourites/all, POST /station/favourites/:id                                                                          | L, E, M                                      |
| 30  | NotificationsScreen (notifications)    | `/notifications`                               | Type chips, infinite list                                                                     | GET /notification?page                                                                                                             | L, E, M                                      |
| 31  | FleetHomeScreen (home)                 | `/fleet`                                       | **Placeholder**: title, text, Log out                                                         | GET /fleet/logout                                                                                                                  | —                                            |
| 32  | UiGalleryScreen (dev)                  | `/dev/ui`                                      | Component gallery (not production)                                                            | none                                                                                                                               | —                                            |
| 33  | CookieCheckScreen (dev)                | `/dev/cookie-check`                            | Tests the OTP session cookie (not production)                                                 | POST /auth/app/login, POST /auth/app/verify                                                                                        | —                                            |

Global, not routes: `AppOfflineScreen`, `AppPermissionDialog`, `AppUpdatePrompt`, `PushListener`,
`ResumeChargingOverlay`, `AppSplashOverlay`, `AppToaster` (`src/app/_layout.tsx`, `src/app/(app)/_layout.tsx`).

**Not built (blueprint F4–F7):** Fleet Sessions, Fleet Invoice, Fleet Profile, Edit Fleet Profile.

### Screen states (Step 3.12)

Found by grepping screen files and their hooks (`useFocusEffect`, `useRefocus`, `RefreshControl`, `AppSkeleton`, `AppErrorState`, `AppEmptyState`, `useOnline`).

| Screen           | Loading      | Error + Retry | Empty | Pull to refresh | Refetch on focus | Offline state |
| ---------------- | ------------ | ------------- | ----- | --------------- | ---------------- | ------------- |
| Map              | locating     | yes           | n/a   | no              | yes              | global only   |
| Stations         | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Station Details  | skeleton     | yes           | yes   | yes             | no               | global only   |
| Charging Summary | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Active Charging  | skeleton     | yes           | n/a   | yes             | yes (+ poll)     | global only   |
| Session Summary  | skeleton     | yes           | yes   | no              | no               | global only   |
| Auto Charge      | sheet        | yes           | no    | no              | no               | global only   |
| Charging History | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Invoice          | skeleton     | yes           | n/a   | no              | no               | global only   |
| Wallet           | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Wallet History   | skeleton     | yes           | yes   | yes             | no               | global only   |
| Add Money        | skeleton     | yes (coupons) | n/a   | no              | no               | global only   |
| Profile          | row skeleton | yes           | n/a   | yes             | yes              | global only   |
| Edit Profile     | n/a          | yes           | n/a   | no              | no               | global only   |
| My Vehicles      | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Edit Vehicle     | skeleton     | yes           | yes   | no              | no               | global only   |
| Favourite Spots  | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Notifications    | skeleton     | yes           | yes   | yes             | yes              | global only   |
| Fleet Home       | no           | no            | no    | no              | no               | global only   |

"Global only" means the full-screen `AppOfflineScreen` covers the app and swallows Android back
(`src/shared/components/AppOfflineScreen.tsx:35`). No screen uses `useOnline` / `useOffline` itself.

---

## 5. API inventory

Base URL: `${apiHost}/v1/app` (`src/core/config.ts:45`). Every request sends `Authorization: Bearer`
(when signed in) and `x-client-token` (`src/core/api.ts:176-184`). Timeout 20 s, `withCredentials`.
Paths come only from `src/core/endpoints.ts`. Every call returns a domain model through a mapper
in the same file.

| Method | Path                                          | Called from (api method)                                                                | Request → response type                              |
| ------ | --------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| GET    | /client/info?details&login&logo&clientDetails | `client-config/api/clientConfig.api.ts:82` getConfig                                    | `ClientInfoDto` → `ClientConfig`                     |
| POST   | /auth/app/login                               | `auth/api/auth.api.ts:36` requestOtp                                                    | `{ contact }` → void                                 |
| POST   | /auth/app/verify                              | `auth.api.ts:40` verifyOtp                                                              | `{ otp, appName }` → `Tokens`                        |
| GET    | /auth/user-by-token                           | `auth.api.ts:48` getUser                                                                | → `User`                                             |
| PUT    | /auth/fcm                                     | `auth.api.ts:53` registerPushToken                                                      | `{ fcmToken }` → void                                |
| POST   | /auth/logout                                  | `auth.api.ts:58` logout                                                                 | → void                                               |
| POST   | /auth/refresh                                 | `src/core/api.ts:155` (interceptor)                                                     | `{ refreshToken }` → `Tokens`                        |
| POST   | /fleet/login                                  | `fleet/api/fleet.api.ts:36` login                                                       | `{ fleetId, contact }` → driverId                    |
| POST   | /fleet/verify-otp                             | `fleet.api.ts:44` verifyOtp                                                             | `{ otp }` → `Tokens`                                 |
| POST   | /fleet/resend-otp                             | `fleet.api.ts:49` resendOtp                                                             | `{ driverId }` → void                                |
| GET    | /fleet/get-by-token                           | `fleet.api.ts:53` getDriver                                                             | → `FleetUser`                                        |
| GET    | /fleet/logout                                 | `fleet.api.ts:63` logout                                                                | → void                                               |
| GET    | /station/locations                            | `stations/api/stations.api.ts:196` getLocations                                         | filters → `StationPin[]`                             |
| GET    | /station                                      | `stations.api.ts:203` getNearby, `:221` searchStations                                  | query → `NearbyStation[]` / `Page`                   |
| GET    | /station/:id                                  | `stations.api.ts:242` getDetails (via `utils/stationCache.ts:52`)                       | → `StationDetails`                                   |
| GET    | /station/favourites/all                       | `stations.api.ts:247` getFavouriteIds, `:254` getFavourites                             | page, search → `string[]` / `Page<FavouriteStation>` |
| POST   | /station/favourites/:id                       | `stations.api.ts:266` setFavourite                                                      | `{ isFavourite }` → void                             |
| GET    | /station/charger/:chargerId                   | `charging/api/charging.api.ts:161` getCharger                                           | `?connectorId` → `ChargerSummary`                    |
| POST   | /ocpp/start/:chargerId?platform               | `charging.api.ts:225` startCharging                                                     | `StartBody` → sessionId                              |
| POST   | /ocpp/stop/:chargerId?platform                | `charging.api.ts:200` stopCharging                                                      | `{ transactionId }` → void                           |
| GET    | /device-transactions/running-transaction      | `charging.api.ts:170` getRunningSessions (used by getLiveSessions)                      | → `RunningSession[]`                                 |
| GET    | /device-transactions/running/:sessionId       | `charging.api.ts:192` getSession                                                        | → `ActiveSession`                                    |
| PUT    | /vehicle/:id?type=Charging                    | `charging.api.ts:216` linkAutoCharge (`AUTO_CHARGE_METHOD = 'put'`, OPEN_QUESTIONS #40) | `AutoChargeLink` → void                              |
| GET    | /device-transactions                          | `history/api/history.api.ts:121` getSessions                                            | → `ChargingSession[]`                                |
| GET    | /invoice/summary/:id                          | `history.api.ts:128` getInvoice                                                         | → `Invoice`                                          |
| GET    | /invoice/:id                                  | `history.api.ts:136` downloadInvoicePdf                                                 | arraybuffer → file URI                               |
| GET    | /profile                                      | `profile/api/profile.api.ts:24` getStats                                                | → `ProfileStats`                                     |
| PUT    | /profile                                      | `profile.api.ts:29` update; `setup/api/setup.api.ts:5` updateProfile                    | `ProfileChangesDto` / `{ first_name }` → void        |
| POST   | /profile/send-otp                             | `profile.api.ts:33` sendOtp                                                             | `{ contact }` → void                                 |
| POST   | /profile/verify-otp                           | `profile.api.ts:37` verifyOtp                                                           | `{ contact, otp }` → void                            |
| DELETE | /profile                                      | `profile.api.ts:43` deleteAccount (off: `DELETE_ACCOUNT_API_ENABLED = false`)           | → void                                               |
| GET    | /vehicle                                      | `vehicles/api/vehicles.api.ts:104` getVehicles                                          | → `Vehicle[]`                                        |
| POST   | /vehicle                                      | `vehicles.api.ts:100` addVehicle                                                        | `NewVehicle` → void                                  |
| PUT    | /vehicle/:id                                  | `vehicles.api.ts:111` updateVehicle                                                     | `NewVehicle` → void                                  |
| PATCH  | /vehicle/:id                                  | `vehicles.api.ts:115` setAutoCharge                                                     | `{ autoCharge }` → void                              |
| PATCH  | /vehicle/primary/:id                          | `vehicles.api.ts:119` setPrimary                                                        | → void                                               |
| DELETE | /vehicle/:id                                  | `vehicles.api.ts:123` deleteVehicle                                                     | → void                                               |
| GET    | /vehicle/brand                                | `vehicles.api.ts:85` getBrands                                                          | → `Brand[]`                                          |
| GET    | /vehicle/model/:brandId                       | `vehicles.api.ts:90` getModels                                                          | → `Model[]`                                          |
| GET    | /vehicle/capacity/:modelId                    | `vehicles.api.ts:95` getCapacities                                                      | → `Capacity[]`                                       |
| GET    | /transactions                                 | `wallet/api/wallet.api.ts:74` getTransactions                                           | page, limit → `Page<WalletTransaction>`              |
| GET    | /coupon                                       | `wallet.api.ts:83` getCoupons                                                           | → `Coupon[]`                                         |
| POST   | /payment                                      | `wallet.api.ts:89` createOrder                                                          | `{ amount (₹), couponId }` → `PaymentOrder`          |
| POST   | /payment/verify                               | `wallet.api.ts:97` verifyPayment                                                        | Razorpay ids → void                                  |
| GET    | /notification?page                            | `notifications/api/notifications.api.ts:26` getPage                                     | → `Page<AppNotification>`                            |

**Socket.IO** (`src/core/socket.ts`, `charging/hooks/useSocket.tsx`, `charging/constants/protocol.constants.ts`): `join` (emit), `StartTransaction`, `status`, `meterValue`, `StopTransaction` (listen). The token is sent in the handshake `auth` (unconfirmed, OPEN_QUESTIONS #34).

**Not implemented (blueprint §2, fleet):** GET /fleet/assigned-vehicle, GET /fleet/running-transaction, POST /fleet/ocpp/stop, GET /fleet/transaction, GET /fleet/running/:sessionId, PUT /fleet/update-profile, and /fleet/fcm (unconfirmed).

---

## 6. Patterns (Step 3, with examples)

1. **Navigation:** Expo Router, typed routes on (`app.config.ts`, `experiments.typedRoutes`).
   The root `Stack` lives in `src/app/_layout.tsx:69`. Each group layout is `GuardedStack`
   (`src/app/(auth)/_layout.tsx:4`), and the guard rules are in `auth/utils/authFlow.ts:58-80`.
   Tabs are a custom `FloatingTabBar` (`home/components/MainTabs.tsx:13`). Params are typed per
   route with `useLocalSearchParams<{…}>` (`src/app/(app)/charging-summary.tsx:6`). Hrefs live in
   constants as `satisfies Record<…, Href>` (`auth/constants/auth.constants.ts:33-48`).
2. **API:** one axios instance, `src/core/api.ts:236`. A request interceptor adds the token and
   client token (`:176`). A response interceptor refreshes on 401 with a queue (`:186-216`); a
   4xx refresh ends the session, a network failure keeps it (`:166-171`). Errors become
   `ApiError` via `toApiError` (`:51`), and the text comes from `getErrorMessage` (`:40`).
3. **Data fetching:** `useRequest` in 20+ hooks (e.g. `wallet/hooks/useWallet.ts`,
   `charging/hooks/useActiveSession.ts:62-110`), `useAction` for writes, and `useSessionData` for
   user and driver. No TanStack Query, Redux or SWR. No screen fetches with `useEffect` directly.
4. **Global state:** Zustand `sessionStore` (mode + tokens), `src/core/session.ts:51`. Contexts:
   Auth (user), Fleet (driver), ClientConfig (`/client/info` + MMKV cache), Socket (one client),
   RunningSessions (resume bar), Theme. All are nested in `src/app/_layout.tsx:44-59`.
5. **Auth & storage:** tokens in SecureStore (`src/core/storage.ts:31-35`,
   keys `access_token`, `refresh_token`, `fleetToken`, `fleetRefreshToken`). Other data in MMKV
   (`:109`). AsyncStorage holds no token or user data, except the Expo Go kv fallback (non-token
   keys, `:69-107`) and the one-time legacy migration (`:154`). Only one session at a time
   (`session.ts:62-66, 84-85`).
6. **Forms:** react-hook-form + zod in 8 hooks. Validation mode per form: `onTouched` (login,
   fleet login, profile setup, vehicle wizard), `onBlur` (edit profile, edit vehicle), `onChange`
   (add money), `onSubmit` (auto charge). Schemas live in `utils/` (`auth/utils/contact.ts`,
   `vehicles/utils/form.ts`).
7. **Toasts / icons / fonts:** 79 `toast.*` calls, all through `src/shared/utils/toast.ts`, and 0
   `Alert.alert`. Icons come from lucide (90 files); the connector icons are custom SVG
   (`shared/components/connectors/`). Brand fonts are 4 `.otf` files loaded by `useBrandFonts`
   (`src/shared/theme/fonts.ts`).
8. **Theme:** tokens for space, layout, radius, icon, type scale and motion (`src/shared/theme/tokens.ts`),
   with colours derived from brand values (`palette.ts`, `color.ts`). Hard-coded colours outside the
   theme: 0. The single `#…` match, `AppAmbientBackground.tsx:53` `url(#fade)`, is an SVG id.
   There are 0 `rgba(` and 0 literal `fontSize` values outside the theme.
9. **Shared components:** 39 `App*` components plus `AppConnectorIcon`. No duplicate buttons or
   inputs. Overlapping pairs: `AppHeader` / `AppPageHeader` / `AppLargeTitleScroll` (three header
   styles) and `AppFade` / `AppReveal`. Used only by the dev gallery: `AppListGroup` and `AppSkeletonText`.
10. **Mocks:** no mock data or mock mode in `src/`. Screens need a backend. Tests mock the api
    files (`tests/stations/station-details-screen.test.tsx:52`).
11. **Multi-step charging flow:** separate routes. Scan (`/scan`) is replaced by Summary
    (`useQrScanner.ts:67`). Start waits for the socket `StartTransaction`, then replaces to the
    session (`useChargingSummary.ts:70`). Stop or the socket `StopTransaction` replaces to the
    summary (`useActiveSession.ts:44`). Complete uses `dismissTo(map)` (`useSessionSummary.ts:44`).
    Swipe back is off on complete (`src/app/(app)/charging/[sessionId]/summary.tsx:11`). Android back goes through
    `AppBackButton`'s `BackHandler` (`shared/components/AppBackButton.tsx:39`), and edit screens use
    `usePreventRemove` (`profile/hooks/useEditProfile.ts:84`, `vehicles/hooks/useEditVehicle.ts:72`).
12. **Screen states:** see the table in section 4.
13. **Cross-imports:** none. Every cross-feature import goes through `index.ts`, and `src/shared` / `src/core` never import features.
14. **Code style:**
    - Files over 300 lines: `dev/screens/UiGalleryScreen.tsx` (712), `charging/screens/ActiveChargingScreen.tsx` (408),
      `profile/screens/ProfileScreen.tsx` (336), `wallet/screens/AddMoneyScreen.tsx` (313), `brand/schema.ts` (311),
      `stations/screens/StationDetailsScreen.tsx` (306), `stations/components/ChargerGroup.tsx` (305).
      Tests: `charging-summary.test.tsx` (453), `active-charging.test.tsx` (343), `map-screen.test.tsx` (340), `station-details-screen.test.tsx` (332), `tests/theme/palette.test.ts` (195, fine).
    - Naming follows the AGENTS.md table. `any`: 0. `console.*`: 0 outside the logger.
      `eslint-disable`: 12 (7 `no-require-imports` for lazy native modules, 4 `exhaustive-deps`, 1 in the logger).
    - Dead code: no unreferenced files. Unused dependencies are listed in section 2.
15. **Layout:** portrait lock (`orientation: 'portrait'`, `supportsTablet: false`). Touch target
    token `minTouch: 44` (`tokens.ts:23`), used by `AppButton` (`:104`), plus 16 `hitSlop`s.
    No fixed width ≥ 100 except `AppDialog` `maxWidth: 400`. Widths come from `useWindowDimensions` (10 files).

---

## 7. Problems found

Security first, then by severity.

| #   | Severity | Where                                                                                                     | Problem                                                                                                                                                                                                                                                                     |
| --- | -------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | medium   | `src/core/storage.ts:151-152`; `docs/PROGRESS.md` (iOS release section)                                   | **Security:** the old Nexin app keeps its session in AsyncStorage under `NEXIN_AUTH_SESSION`. Migration doesn't read it, so after an upgrade users are logged out and the old unencrypted session stays on the device.                                                      |
| 2   | low      | `src/app/dev/cookie-check.tsx`, `src/features/dev/utils/devTools.ts:3`                                    | **Security:** dev routes ship in every bundle and are blocked only at runtime when `APP_ENV === 'production'`. Staging builds can open `/dev/cookie-check`, which posts real login / verify calls.                                                                          |
| 3   | low      | `src/features/notifications/utils/push.ts:84`                                                             | **Security:** the FCM token is put into the message string, so `redact()` can't hide it. Debug only, and currently silenced by #4.                                                                                                                                          |
| 4   | low      | `brand/env.ts:23-33`                                                                                      | **Security / config:** client tokens are committed (documented as not secret, can be overridden by EAS env). Staging and production share token `2a3a…a331` while their hosts differ. Confirm (Q5).                                                                         |
| 5   | high     | `src/core/log.ts:20-21`                                                                                   | Logger output is commented out (`// console[level](...args)`, commit `6ebb227`). No warn or error is ever printed, even in dev. Lint flags the unused `args`.                                                                                                               |
| 6   | high     | `package.json`                                                                                            | No crash reporting. `@sentry/react-native` is not installed (blueprint §5, Phase 9). Together with #5, field errors are invisible.                                                                                                                                          |
| 7   | high     | `src/features/home/screens/FleetHomeScreen.tsx:9-30`; `src/core/endpoints.ts:10-16`                       | Fleet F3–F7 not built. Fleet Home is a placeholder and 6 fleet endpoints are missing. Fleet logins land on an empty screen if the flag is turned on.                                                                                                                        |
| 8   | medium   | `src/app/(setup)/profile.tsx`, `src/app/(app)/(tabs)/profile.tsx`                                         | Both resolve to URL `/profile` (groups add nothing to the URL). In-app hrefs are group-qualified, so they work, but a deep link `nexinev://profile` is ambiguous. `charging/utils/resume.ts:4` matches `/profile` by pathname. The blueprint's own tree has the same clash. |
| 9   | medium   | `src/app/(app)/charging-summary.tsx`, `charging/[sessionId]/summary.tsx`, `src/app/(app)/auto-charge.tsx` | Route names differ from blueprint §3 (`charging/summary`, `[sessionId]/complete`, `charging/auto-charge`). Deep links, push tap routing (`notifications/utils/pushRoute.ts`) and docs disagree.                                                                             |
| 10  | medium   | `src/shared/components/AppOfflineScreen.tsx:22,35`                                                        | Offline is one full-screen overlay that blocks back. AGENTS.md rule 11 and blueprint A9 ask for per-screen offline states and a non-blocking banner. A live charging screen is hidden whenever the network drops.                                                           |
| 11  | medium   | `app.config.ts:84-87, 160-218`                                                                            | No Razorpay ProGuard rules and no iOS `LSApplicationQueriesSchemes` for UPI apps (blueprint §5 Payments). Not verified with a real release payment (PROGRESS).                                                                                                              |
| 12  | medium   | `docs/PROGRESS.md` (Pending, Smaller gaps)                                                                | A returning user without location permission isn't sent to the permissions screen.                                                                                                                                                                                          |
| 13  | low      | `src/features/wallet/api/wallet.api.ts:68`                                                                | Hard-coded `'INR'` fallback breaks the white-label rule. It should be `brand.currency.code`.                                                                                                                                                                                |
| 14  | low      | `src/features/setup/api/setup.api.ts:5`, `src/features/profile/api/profile.api.ts:29`                     | Two api methods for the same `PUT /profile`.                                                                                                                                                                                                                                |
| 15  | low      | `src/features/home/screens/FleetHomeScreen.tsx`                                                           | A fleet screen sits in the `home` feature.                                                                                                                                                                                                                                  |
| 16  | low      | `src/features/app-update/api/appUpdate.api.ts`                                                            | `api/` file wraps a native module, not the network (AGENTS.md rule 3).                                                                                                                                                                                                      |
| 17  | low      | `package.json`                                                                                            | Unused deps: `@expo/ui`, `expo-symbols`, `expo-device`, `react-native-web`, `react-dom`.                                                                                                                                                                                    |
| 18  | low      | `useStationList.ts:67`, `useWalletHistory.ts:59`, `useNotifications.ts:85`, `CookieCheckScreen.tsx:47`    | `react-hooks/exhaustive-deps` disabled. These could cause stale-closure bugs; review each one.                                                                                                                                                                              |
| 19  | low      | Section 6 item 14 list                                                                                    | 7 source files over 300 lines. `ActiveChargingScreen.tsx` (408) is the one to split first.                                                                                                                                                                                  |
| 20  | low      | `src/shared/components/AppHeader.tsx`, `AppPageHeader.tsx`, `AppLargeTitleScroll.tsx`                     | Three header components, and `AppListGroup` / `AppSkeletonText` are used only in the dev gallery.                                                                                                                                                                           |
| 21  | low      | `docs/PROGRESS.md:5-27, 28-63`                                                                            | Stale docs: Phase 9 says "Not started" though push shipped. It says start charging is "development-only", but `START_CHARGING_ENABLED = true` (`charging.constants.ts:71`, commit `9b63e1c`). It mentions `ComingSoonScreen`, which is not found.                           |
| 22  | low      | git log                                                                                                   | `d9f7384` mixes three changes in one 193-character subject. The newest subjects (`feat: enhance …`) are vague.                                                                                                                                                              |
| 23  | low      | `src/features/wallet/hooks/useWalletHistory.ts`                                                           | Credit / debit filtering happens on the client over paged data (OPEN_QUESTIONS #18).                                                                                                                                                                                        |

Checked and OK: `.env`, `/credentials/` (keystore), `brand/firebase/`, `/android`, `/ios` are gitignored and not
tracked (`git ls-files` empty). Release builds strip `console` (`babel.config.js`). Secret-like keys are redacted in logs (`log.ts:5-16`). There is no `any`, and no token is in AsyncStorage.

---

## 8. Health checks

| Check              | Result                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit` | exit 0, **0 errors**                                                                                                                        |
| `npx expo lint`    | exit 0, **0 errors, 2 warnings**, both in `src/core/log.ts`: unused `eslint-disable no-console` directive (line 1), unused `args` (line 20) |
| `npx jest`         | not run (not requested). PROGRESS reports 86 suites / 761 tests passing on 2026-12-03.                                                      |

---

## 9. Migration plan

Each phase is one small branch. After each one, run `npx tsc --noEmit`, `npx expo lint`, `npx jest`.

**Phase 0: Setup hygiene (no behaviour change except logs)**

- Restore `console[level](...args)` in `src/core/log.ts`, or confirm it was disabled on purpose (Q6).
- Add `@sentry/react-native` (`npx expo install`), and send `log.error` to it.
- Remove unused deps (#17). Fix the 2 lint warnings. Bring `docs/PROGRESS.md` up to date. Create `docs/SPEC.md` from section 4.
- Settle the dev-client question (Q2).
- Risks: Sentry's native module needs a rebuild and isn't in Expo Go. Removing `react-native-web` changes nothing on native.
- Test on device: cold start, login, then cause a network error and see it in Metro logs and Sentry.

**Phase 1: Auth**

- Migrate `NEXIN_AUTH_SESSION` into SecureStore and delete it (#1). This needs the old app's format (Q10).
- Optionally flatten `(fleet-auth)` into `(auth)` (Q3).
- Risks: a wrong migration logs users out or keeps a dead token. Guard it with the existing `legacyMigrated` flag.
- Test: install the store build of the old app, log in, install this build over it, and stay signed in. Then log out and log back in.

**Phase 2: First-run setup**

- Fix the `/profile` URL clash (#8), e.g. rename `(setup)/profile.tsx` → `(setup)/name.tsx` (Q4). Update `START_HREF`, `SETUP` hrefs and tests.
- Send a returning user without location permission to the permissions screen (#12).
- Fold `setupApi` into `profileApi` (#14).
- Test: a new user goes through name → vehicle → permissions. Kill the app mid-setup and reopen: it resumes at the right step.

**Phase 3: Stations / home**

- Per-screen offline states for Map, Stations and Station Details (#10, pattern decided in Q7).
- Test: airplane mode on each tab. Data stays visible, a banner shows, and Retry works when the connection is back.

**Phase 4: Charging**

- Rename the routes (#9): `charging-summary` → `charging/summary`, `[sessionId]/summary` → `[sessionId]/complete`, `auto-charge` → `charging/auto-charge`.
  Update `CHARGING_HREF`, `notifications/utils/pushRoute.ts`, `charging/utils/resume.ts` and tests.
- Split `ActiveChargingScreen.tsx` (#19). Add a charging offline state (keep the last values, show "reconnecting").
- Risks: a missed href leads to an unmatched route. A push tap on an old build is unaffected (routing is in-app).
- Test: scan → summary → start → live → stop → complete on a real charger. Tap each push type. Use Android back on each step.

**Phase 5: Wallet**

- Razorpay config plugin: ProGuard rules + iOS UPI query schemes (#11). Replace the `'INR'` fallback (#13).
- Test: a real low-value top-up on an Android **release** build and on iOS, plus a cancelled payment and a coupon payment.

**Phase 6: Profile, vehicles, history, notifications**

- Review the `exhaustive-deps` disables (#18). Consolidate the header components (#20).
- Test: edit profile with contact OTP, add / edit / delete a vehicle, the history and invoice PDF, and the notifications list.

**Phase 7: Fleet (F3–F7)**

- Add the 6 fleet endpoints, `fleetApi` methods and mappers. Move `FleetHomeScreen` into `features/fleet`. Build Home, Sessions, Invoice, Profile and Edit Profile, plus the routes under `(fleet)/fleet/`.
- Risks: backend #8 (does refresh work for fleet tokens?). Only the flag hides it, so keep it off until this is done.
- Test: with `features.fleet: true` on a dev build, go through fleet login, assigned vehicle, running session stop, sessions, invoice, profile edit and logout.

**Phase 8: Release hardening**

- Keep dev routes out of non-dev builds (#2, Q9). Add deep-link domains and iOS Associated Domains. Test every deep link while logged out.
- Test: open every deep link signed out (it must land on login) and signed in.

---

## 10. Open questions

1. The blueprint block in the request was empty. Is `docs/BLUEPRINT.md` + `AGENTS.md` the right target, or is there a newer blueprint file?
2. Should the project use `expo-dev-client`? `BLUEPRINT.md` §5 says use it from day one; `AGENTS.md` says don't.
3. Keep the nested `(auth)/(fleet-auth)` group (it lets the fleet flag gate those routes), or flatten it as the blueprint shows?
4. Which screen should own the URL `/profile`: the setup name step or the Profile tab? (Proposal: rename the setup route.)
5. Staging and production use the same client token while development uses another (`brand/env.ts:28,33`). Is that intended?
6. Was turning off the logger in `6ebb227` intentional, e.g. to quiet Metro? If so, should it stay on for `warn` and `error`?
7. Offline: keep the full-screen blocking overlay, or move to the blueprint's banner plus per-screen states?
8. Fleet mode is off for Nexin. Build F3–F7 now, or later?
9. Should dev routes (`/dev/ui`, `/dev/cookie-check`) be left out of staging builds as well as production?
10. What does the old Nexin app store under `NEXIN_AUTH_SESSION`? The source of the published app is needed for the migration.
11. Should the route names change to match the blueprint exactly (Phase 4), or should the blueprint be updated to the current names?
12. Touch targets: the blueprint asks for targets of at least 48 (per the owner, 2026-12-09;
    not found in the text of `docs/BLUEPRINT.md`), but `layout.minTouch` in
    `src/shared/theme/tokens.ts` is 44 (Apple's minimum; Android's guideline is 48 dp). Which
    one should the template use? Left at 44 until decided; changing it moves every row, button and
    icon button that uses it.
13. Backend questions are tracked in `docs/OPEN_QUESTIONS.md` (47 entries). The ones blocking the
    phases above: #8 (fleet refresh), #13 (`/fleet/fcm`), #30 (QR format), #40 (auto-charge PUT vs POST), #19 (delete account).

---

## 11. Remaining rule breaks (against AGENTS.md as rewritten on 2026-12-08)

Phase 0 fixed problems #5 (logger), #6 (Sentry) and #17 (unused packages) and the 2 lint
warnings. These still break the rulebook. They are listed here, not fixed.

| #   | Rule (AGENTS.md)                                                                             | Where                                                                                                                                                                                                                                         | Break                                                                                                                                                      |
| --- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Arch 12: offline banner + per-screen states, nothing blocks live charging                    | `src/shared/components/AppOfflineScreen.tsx:22,35`; `src/app/_layout.tsx` (mounted globally)                                                                                                                                                  | Full-screen offline cover that also swallows Android back. It covers Active Charging too.                                                                  |
| R2  | Arch 11: offline state on every list/detail screen                                           | all 18 data screens (section 4 table, "global only")                                                                                                                                                                                          | No screen uses `useOnline` / `useOffline`.                                                                                                                 |
| R3  | Navigation: no two files on one URL                                                          | `src/app/(setup)/profile.tsx` vs `src/app/(app)/(tabs)/profile.tsx`                                                                                                                                                                           | Both resolve to `/profile` (moves to `/setup/name` in Phase 2).                                                                                            |
| R4  | Arch 2/3: network calls only in `api/`                                                       | `src/features/dev/screens/CookieCheckScreen.tsx:80,100`                                                                                                                                                                                       | Dev screen calls `api.post` directly.                                                                                                                      |
| R5  | Arch 3: `api/` holds network calls only                                                      | `src/features/app-update/api/appUpdate.api.ts:26-50`                                                                                                                                                                                          | Wraps the store-update native module, not the network.                                                                                                     |
| R6  | Arch 4: writes go through `useAction`                                                        | `src/features/charging/hooks/useStartCharging.ts:72`; `src/features/stations/hooks/useStationDetails.ts:49,72`                                                                                                                                | Start charging (own phase state machine) and the favourite toggle track pending by hand.                                                                   |
| R7  | Arch 10: no token or raw response in a log message                                           | `src/features/notifications/utils/push.ts:84`; `src/features/stations/api/stations.api.ts:238`                                                                                                                                                | FCM token and the whole raw station response go into the message string, so `redact()` can't hide them. Both print now that logging is back on (dev only). |
| R8  | White-label: no inline currency                                                              | `src/features/wallet/api/wallet.api.ts:68`                                                                                                                                                                                                    | `'INR'` fallback instead of `brand.currency.code`.                                                                                                         |
| R9  | ~~Code style: static styles in `StyleSheet.create`~~ **Cleared 2026-12-09** (see note below) | Was: 275 inline `style={{…}}` outside dev, most with spacing tokens; top files: `AddMoneyScreen.tsx` (9), `EditProfileScreen.tsx`, `InvoiceScreen.tsx`, `ActiveChargingScreen.tsx`, `ChargerCard.tsx` (8 each); `src/app/(app)/_layout.tsx:8` | Spacing-only objects belong in `StyleSheet.create`; only colours go inline.                                                                                |
| R10 | Code style: components are arrow consts                                                      | `src/app/_layout.tsx:69` (`function AppShell`)                                                                                                                                                                                                | Non-route component declared with `function`.                                                                                                              |
| R11 | Forms: errors show `onTouched` unless there is a reason                                      | `profile/hooks/useEditProfile.ts:60` and `vehicles/hooks/useEditVehicle.ts:49` (`onBlur`), `wallet/hooks/useAddMoney.ts:47` (`onChange`), `charging/hooks/useAutoChargeVehicle.ts:35` (`onSubmit`)                                            | Different modes with no comment saying why.                                                                                                                |
| R12 | ~~File rules: split past ~300 lines~~ **Cleared 2026-12-09** (see note below)                | Was: `ActiveChargingScreen.tsx` (408), `ProfileScreen.tsx` (336), `AddMoneyScreen.tsx` (313), `StationDetailsScreen.tsx` (306), `ChargerGroup.tsx` (305); dev `UiGalleryScreen.tsx` (712)                                                     | Too long.                                                                                                                                                  |
| R13 | Feature boundaries                                                                           | `src/features/home/screens/FleetHomeScreen.tsx`; `src/features/setup/api/setup.api.ts:5`                                                                                                                                                      | Fleet screen in `home`; second api method for `PUT /profile` (profile owns it).                                                                            |
| R14 | ~~Hooks: no stale closures~~ **Cleared 2026-12-09** (see note below)                         | Was: `stations/hooks/useStationList.ts:67`, `wallet/hooks/useWalletHistory.ts:59`, `notifications/hooks/useNotifications.ts:85`, `dev/screens/CookieCheckScreen.tsx:47`                                                                       | `react-hooks/exhaustive-deps` disabled with no reason given.                                                                                               |

**Cleared in the code cleanup (branch `refactor/simplify-code`, 2026-12-09):**

- **R9**: static spacing, sizes and radius moved into `StyleSheet.create` in every feature and
  the shared kit (commits 0335d6b to db9b2cd). 82 `style={{…}}` are left outside `dev/`, all
  allowed by the rule: 72 hold only a theme colour and/or the theme font, and 10 depend on
  props, state or the window (the orbit dot in `auth/components/OnboardingArt.tsx`, the scan
  window in `charging/components/ScanFrame.tsx`, the measured page width in
  `charging/components/ResumeChargingBar.tsx`, the chevron rotation in
  `charging/components/EstimateCard.tsx`, the sheet max height in
  `charging/components/OptionSheet.tsx`, and 5 width/height props in shared components such as
  `AppSkeleton`). Inset- and tab-bar-dependent padding also stays inline in style arrays.
  Not swept: `src/features/dev` (non-production tools).
- **R12**: the five long files were split (commits ccababc, 44a988e, 5586652, f859b4e,
  b41f45b). They are now 145, 196, 145, 236 and 152 lines. Left: dev `UiGalleryScreen.tsx`
  (712), not shipped in production. The longest shipped file is
  `stations/components/StationListCard.tsx` (294).
- **R14**: `useWalletHistory` and `useNotifications` now use `usePagedRequest` (d0e2538), so
  their disables are gone. Two remain, now with a reason or out of scope:
  `stations/hooks/useStationList.ts:66` (`center` is captured through `key`; a new object for
  the same place must not reload, said in the comment above it) and
  `dev/screens/CookieCheckScreen.tsx:47` (dev tool, runs once on mount).

Checked and clean: data fetching (every load goes through `useRequest` / `useSessionData`),
mocks (none in `src/`), toasts (all through `shared/utils/toast.ts`, no `Alert.alert`), icons
(lucide + connector SVGs only), images (all via `shared/assets/images.ts`), endpoints (only in
`core/endpoints.ts`), cross-feature imports (index.ts only), `any` (0), `console.*` (logger only).
