# App spec: screens and flow

Last updated 2026-12-08 (Phase 0). One entry per screen: route, what it does, API calls and
states. Behaviour details are in docs/BLUEPRINT.md section 4 and UI copy in
docs/screen-audit.md. Update this file whenever a route or screen changes.

States: L = loading skeleton, E = error with Retry, M = empty state, O = offline state.
Offline is a small banner at the top (`AppOfflineBanner`) that blocks nothing. A failed screen says
"You're offline" (`AppErrorState`) and loads again when the connection is back (`useRequest`).

## Flow

```text
/ (StartRedirect: config + session)
├─ no session ─────── /onboarding (first launch) → /login → /otp
│                     └─ fleet flag on: /fleet-login → /fleet-otp ──────────────┐
├─ consumer, setup open ── /(setup)/profile → /vehicle → /permissions ──┐       │
├─ consumer ───────────── (app) tabs: /home · /stations · [Scan] · /wallet · /profile
│    Scan ─→ /scan ─→ /charging-summary ─→ /charging/[sessionId] ─→ /charging/[sessionId]/summary
│    Station ─→ /station/[stationId] ─→ connector ─→ /charging-summary
└─ driver ─────────────── (fleet) /fleet ◄──────────────────────────────────────┘
```

Planned route changes: `/(setup)/profile` → `/setup/name` (Phase 2, so `/profile` is only the
Profile tab); `/charging-summary` → `/charging/summary`, `/charging/[sessionId]/summary` →
`/charging/[sessionId]/complete`, `/auto-charge` → `/charging/auto-charge` (Phase 4).

## Launch and auth (feature: auth)

1. **Start** `/`: shows the native splash + overlay while it loads the client config and the
   session, then redirects to onboarding, login, the open setup step, home or fleet.
   API: GET /client/info, GET /auth/user-by-token or GET /fleet/get-by-token. States: E (BootErrorScreen).
2. **Onboarding** `/onboarding`: 3 slides, Skip / Get Started → Login. No API.
3. **Login** `/login`: phone or email (by `loginType`), fleet link (fleet flag), legal links.
   API: POST /auth/app/login.
4. **OTP** `/otp?type&value`: 4 digits, autofill, 30 s resend. API: POST /auth/app/verify,
   GET /auth/user-by-token, POST /auth/app/login (resend).
5. **Fleet Login** `/fleet-login` (fleet flag): Fleet ID + phone. API: POST /fleet/login.
6. **Fleet OTP** `/fleet-otp?fleetId&contact&driverId`: API: POST /fleet/verify-otp,
   POST /fleet/resend-otp, GET /fleet/get-by-token.

## First-run setup (feature: setup)

7. **Profile Setup** `/(setup)/profile`: name + terms. API: PUT /profile.
8. **Vehicle Setup** `/vehicle`: brand → model → capacity → details, Skip. API: GET
   /vehicle/brand, /vehicle/model/:brandId, /vehicle/capacity/:modelId, POST /vehicle. States: L, E, M.
9. **Permissions** `/permissions`: location + notifications rows, Continue. API: PUT /auth/fcm
   after notifications are allowed.

## Tabs and discovery (features: home, stations, wallet, profile)

10. **Map** `/home`: clustered stations, filters, nearby sheet (runs under the tab bar;
    nearby stations load only from the user's real location), my location, resume-charging
    bar. API: GET /station/locations, GET /station, GET /device-transactions/running-transaction.
    States: thin sliding loading bar above the tab bar (locating, loading stations; map stays
    usable), E.
    Refetch on focus. The top bar's Info button (left of Filters) opens the Status guide sheet.
11. **Stations** `/stations?focus`: search, infinite list, favourite toggle, an Info button
    in the header that opens the Status guide sheet. API: GET /station,
    GET /station/favourites/all, POST /station/favourites/:id. States: L, E, M, pull-to-refresh.
12. **Scan tab**: a button that pushes `/scan`; `/scanner` itself never renders.
13. **Wallet** `/wallet`: balance + latest transactions. API: GET /auth/user-by-token,
    GET /transactions. States: L, E, M, pull-to-refresh.
14. **Profile** `/(app)/(tabs)/profile` (URL `/profile`): account, stats, notifications toggle,
    support, logout, delete account. API: GET /profile, POST /auth/logout. States: L, E.
15. **Station Details** `/station/[stationId]`: hero, info, directions, call, share, chargers and
    connectors; a free connector opens Charging Summary. API: GET /station/:id,
    GET /station/favourites/all, POST /station/favourites/:id. States: L, E, M, pull-to-refresh.

## Charging (feature: charging)

16. **QR Scanner** `/scan`: camera permission, scan, invalid-QR card, then replaces itself with
    Charging Summary. No API.
17. **Charging Summary** `/charging-summary?chargerId&connectorId&from`: amount / kWh / battery,
    estimate, vehicle picker, balance check (→ Add Money), start + preparing sheet (90 s
    timeout). API: GET /station/charger/:chargerId, GET /vehicle, GET /auth/user-by-token,
    POST /ocpp/start/:chargerId. Socket: `join`, `status`, `StartTransaction`. States: L, E, M.
18. **Active Charging** `/charging/[sessionId]`: live ring, stats, timer, stop, auto-charge sheet,
    keep-awake. API: GET /device-transactions/running/:sessionId (focus, poll, `meterValue`),
    POST /ocpp/stop/:chargerId, GET /vehicle, PUT /vehicle/:id?type=Charging. Socket:
    `StopTransaction` → Session Summary. States: L, E. Must never be covered by an offline screen.
19. **Session Summary** `/charging/[sessionId]/summary`: a digital receipt (`SessionReceipt` from
    history: success header, amount paid, session details, billing with the GST split, dashed
    dividers), filling the screen below the top bar. Top bar: back (goes home) and a download icon. No Go
    Back button; no swipe back.
    API: GET /device-transactions/running/:sessionId, GET /invoice/:id (PDF). States: L, E, M.
20. **Auto Charge** `/auto-charge?macId`: brand / model, reg no, max amount. API: GET
    /vehicle/brand, /vehicle/model/:brandId, GET /vehicle, PUT /vehicle/:id?type=Charging.

## History, wallet, vehicles, profile, notifications

21. **Charging History** `/charging/history?filter`: all / completed / active. API: GET
    /device-transactions. States: L, E, M, pull-to-refresh.
22. **Invoice** `/invoice/[id]`: the same receipt card as Session Summary (`InvoiceReceipt`:
    session, location and billing sections, total, session-ID barcode), PDF download + share from a download icon in the header (no bottom
    button). API: GET
    /invoice/summary/:id, GET /invoice/:id. States: L, E.
23. **Wallet History** `/wallet/history`: all / credit / debit, infinite scroll. API: GET
    /transactions. States: L, E, M, pull-to-refresh.
24. **Add Money** `/wallet/add?amount&source`: amount, quick picks, coupons (coupon flag),
    Razorpay, result sheet. API: GET /coupon, POST /payment, POST /payment/verify,
    GET /auth/user-by-token. States: L, E (coupons).
25. **My Vehicles** `/vehicles`: cards, primary, auto-charge toggle, delete. API: GET /vehicle,
    PATCH /vehicle/:id, PATCH /vehicle/primary/:id, DELETE /vehicle/:id. States: L, E, M.
26. **Add Vehicle** `/vehicles/add`: the setup wizard without Skip. API as #8.
27. **Edit Vehicle** `/vehicles/[vehicleId]/edit`: wizard prefilled by id, unsaved-changes
    guard. API: GET /vehicle, brand / model / capacity, PUT /vehicle/:id. States: L, E, M.
28. **Edit Profile** `/profile/edit`: name, email, phone, GST, contact OTP, unsaved-changes
    guard. API: POST /profile/send-otp, POST /profile/verify-otp, PUT /profile. States: E.
29. **Favourite Spots** `/favorites`: search, list, unfavourite. API: GET
    /station/favourites/all, POST /station/favourites/:id. States: L, E, M, pull-to-refresh.
30. **Notifications** `/notifications`: type chips, infinite list. API: GET /notification.
    States: L, E, M, pull-to-refresh.

## Fleet (feature: fleet, fleet flag)

31. **Fleet Home** `/fleet`: placeholder with Log out. API: GET /fleet/logout.
    Not built yet (F3–F7): Home content, Sessions, Invoice, Profile, Edit Profile.

## Global (not routes)

Offline banner, permission-blocked dialog, store update prompt, push listener, resume-charging
overlay, splash overlay, toaster (`src/app/_layout.tsx`, `src/app/(app)/_layout.tsx`). No crash
reporting: Sentry was removed on 2026-12-16.

Dev only (not in production): `/dev/ui` (component gallery), `/dev/cookie-check` (OTP cookie test).
