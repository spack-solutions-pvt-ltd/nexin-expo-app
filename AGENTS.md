# EV Charging App Template (Expo)

This repo is a WHITE-LABEL TEMPLATE for an EV charging app (consumer + fleet driver modes).
It is a rebuild of the bare RN app "Cruze EV". Each client gets its own repo created from this
template; the ONLY per-client differences live in `brand/` and EAS env vars / secrets.

This file is the single rulebook. When another doc disagrees with it, this file wins.

## Source of truth

- AGENTS.md (this file): stack, architecture, code style, git and workflow rules.
- docs/SPEC.md: the app flow, one entry per screen (route, purpose, API calls, states).
- docs/BLUEPRINT.md: API contract, screen behaviour, bugs to fix. Its stack and folder sections
  are history: where they differ from this file, follow this file.
- docs/screen-audit.md: exact UI copy per screen. Use it verbatim.
- docs/DESIGN.md: how the UI looks. Never style a screen ad hoc; use the App\* kit in
  src/shared/components and the tokens in src/shared/theme.
- docs/AUDIT.md: where the code still breaks these rules.
- docs/PROGRESS.md (what is done) and docs/OPEN_QUESTIONS.md (what waits on someone else).
- ../Cruzev_nexin_whitelable_app: old app, read-only reference. Never copy its bugs
  (BLUEPRINT section 1 list).

## Stack (do not swap without asking)

- Expo SDK (latest stable), TypeScript strict, React Compiler on.
- **Development builds use expo-dev-client** (`npm start` = `expo start --dev-client`; build one
  with `npx expo run:android|ios` or the `development` EAS profile). Expo Go (`npm run start:go`)
  is a limited preview: `kv` falls back to AsyncStorage via `isExpoGo` in src/core/storage.ts,
  and any new native-only library must be guarded the same way or listed as Expo Go-incompatible.
- **Navigation: Expo Router** with typed routes and route groups (see Navigation below). Never
  add React Navigation navigators directly.
- React Context (AuthContext, FleetContext, ClientConfigContext, Socket, RunningSessions) +
  plain axios; Zustand (token store only); react-hook-form + zod; socket.io-client.
- expo-secure-store (tokens), react-native-mmkv (everything else), react-native-maps +
  supercluster, expo-location, expo-camera, expo-in-app-updates (store update prompt; skipped in
  Expo Go), @react-native-firebase/messaging + expo-notifications, react-native-razorpay,
  @gorhom/bottom-sheet, expo-file-system + expo-sharing, expo-keep-awake, lucide-react-native,
  sonner-native (toasts, only via src/shared/utils/toast.ts). No crash reporting SDK (Sentry was
  removed on 2026-12-16).
- Install native deps with `npx expo install`, never plain npm, so versions match the SDK.

## White-label rules (most important)

- NEVER hard-code a brand name, colour, URL, host, token, bundle id, scheme, phone regex,
  currency, locale, map region or amount limit in app/ or src/. Read it from `src/core/config`
  (build-time, from brand/) or `useClientConfig()` (runtime, from GET /client/info).
- Runtime values from /client/info win over build-time fallbacks for brand name, logo, legal
  and support URLs, login type and feature flags.
- Feature flags (fleetFeature, couponFeature) must fully hide their UI and routes when off.
- If you need a new brand-specific value, add it to the brand schema (brand/schema.ts) with a
  default, never inline it.
- Secrets (Maps keys, Firebase files, keystore) come from `.env`
  locally and EAS env vars in builds. Never commit them; `.env.example` lists every name.

## Navigation (Expo Router)

- Routes live in `src/app/`, typed routes are on (`experiments.typedRoutes`).
- Four route groups, each with a one-line `_layout.tsx` that renders `GuardedStack`:
  `(auth)` signed out, `(setup)` signed in but first-run steps open, `(app)` consumer,
  `(fleet)` driver. The session decides the group (`auth/utils/startRoute.ts`), so a signed-out
  deep link can never open a signed-in screen. `(auth)/(fleet-auth)` adds the fleet flag check.
- `/` is only the root `StartRedirect`. Never put an `index.tsx` directly inside a group: groups
  add nothing to the URL, so it would also be `/` and loop the guard redirect.
- Two files must never resolve to the same URL. `/profile` belongs to the Profile tab
  (`(app)/(tabs)/profile.tsx`); the setup name step moves to `/setup/name` in Phase 2.
- Hrefs live in the feature's constants file, group-qualified and typed:
  `as const satisfies Record<string, Href>`. Never write a path string in a screen or hook.
- Route params: read with `useLocalSearchParams<{ ... }>()` in the route file and pass plain,
  serialisable props to the screen (ids, not objects or functions).
- Multi-step flows are separate routes; use `router.replace` when going back to the previous
  step would be wrong (scan → summary → live session → complete). Android back and swipe back
  must never land on a finished step.
- The Scan tab is a button that pushes `/scan`; the camera never mounts inside the tab bar.

## Architecture rules

1. src/app/\*\* are thin route files: read params, render a screen from a feature's index.ts.
   No fetching, no state. They stay default exports because expo-router needs them.
2. Endpoint paths live only in src/core/endpoints.ts (`ENDPOINTS.DOMAIN.ACTION`, functions for
   paths with params). Never write a URL string anywhere else.
3. `api/<feature>.api.ts`: every network call of the feature, and nothing else. It exports one
   object, `<feature>Api = { getUser, ... }`. Each call returns a domain model, never raw
   `response.data`. The DTO mappers (`toUser`, `toFleetUser`, ...) are named exports of
   `mappers/<feature>.mapper.ts`, used by the api object and by tests. Components never see raw
   API shapes.
4. `hooks/`: one hook per file (`useLoginForm.ts`). A context provider sits in the file of its
   hook (`useAuth.tsx` holds `AuthProvider` + `useAuth`). Write a hook when the logic loads
   data, runs effects, is shared, or needs its own test. Simple screen-only state (a toggle,
   the selected tab, an open sheet) stays in the screen; no hook just to hold one `useState`.
   A function with no React hook inside is not a hook: don't name it `useX`.
   Load data with `useRequest`, run writes with `useAction`, keep per-account data (user,
   driver) in `useSessionData` (src/core/request.ts).
   A list loaded a page at a time uses `usePagedRequest`; reloading when the user comes back
   to a mounted screen uses `useRefocus`; pull-to-refresh uses `useRefresh` (all in
   src/core/request.ts). Don't hand-roll any of them.
   No `useEffect` + `useState` fetching, no TanStack Query, Redux or SWR.
5. `utils/`: pure helpers and rules with no React or UI imports, so tests load them directly.
   A file that also reads storage or calls the API says so in its first comment. A helper
   with one caller stays in that caller's file; move it to `utils/` when a second caller
   appears or it needs its own test.
6. Zustand = client state only (the token store in src/core/session.ts, the splash
   phase in src/core/splash.ts, filters). Server data
   lives in the contexts (user, driver, client config) or in a screen's `useRequest`. Contexts
   reset on every session change and drop responses for the previous session.
7. Errors: `apiError` + `isX` guards from src/core/api.ts, shown with `getErrorMessage` and
   `toast` from src/shared/utils/toast.ts. Never call sonner-native or `Alert.alert` directly.
8. Features import each other only via their index.ts. src/shared and src/core never import
   src/features.
9. Money is computed in paise (integers), converted with src/shared/utils/money.ts. Format only
   at render time.
10. No `any` in api/hooks. No console.\* in committed code: use `log` from src/core/log.ts,
    which prints in development and nothing in release. Pass data
    as the second argument so it is redacted; never put a token or a raw response in the
    message string.
11. Screen states: every list/detail screen has loading (skeleton), error (+Retry), empty and
    offline states, plus pull-to-refresh where the data can change.
12. Offline: a non-blocking offline banner plus per-screen offline states (keep the last data
    on screen, say it may be out of date, retry when back online). Nothing may block or cover
    the live charging screen.
13. No mock data or mock mode in src/. Screens talk to the real backend; tests mock api files.
14. Tests: pure logic (mappers, utils, rules) is tested directly. Flow tests render screens
    with @testing-library/react-native inside `AppProviders` (tests/helpers/render.tsx), or
    through the real router with `renderRouter`; they mock the feature's api file
    (`jest.mock('@/features/auth/api/auth.api')`), never hooks. Never hard-code a client's
    value (host, brand name, colour, token) in a test: read it from `brand/` or
    `src/core/config`, so the test passes for every client.

## Keep it simple

The code should read as if one careful developer wrote it, and a new developer should follow
it without a tour.

- Solve today's need. No abstraction, wrapper, option or file "for later".
- Before adding a file, prop, hook or folder level, check that an existing one can't do it.
  Flat beats nested.
- Shared kit (`src/shared/components`): add a component only when two features (or two
  screens) need the same UI today. Prefer one variant prop on an existing component over a
  new component; keep props few and named for what the caller means. UI used by one feature
  stays in that feature's `components/`.
- Remove duplication that means the same thing; leave code that only looks alike.
- Plain, explicit TypeScript over clever generics, overloads or type tricks.
- Use the design tokens and white-label config above; never inline a brand value.
- No new dependency without the owner's approval.
- A refactor never changes behaviour, UI or API contracts. Change working code only when it is
  clearly easier to read or maintain afterwards, and prove it with tsc, lint and jest.

## Folder layout

```
brand/                    per-client values: brand.config.ts, env.ts (hosts, client tokens),
                          schema.ts, map-style.json, assets/, fonts/, firebase/ (gitignored)
plugins/                  Expo config plugins (release signing, iOS release env, Firebase)
scripts/                  brand and release preflight checks (tsx)
src/app/                  expo-router route files (thin, default exports)
src/core/*.ts             infrastructure, flat files: api, config, endpoints, log, maps,
                          network, payments, permissions, request, session, socket,
                          splash, storage
src/shared/
  components/             App* kit (AppText, AppButton, AppScreen...) + connectors/, index.ts
  theme/                  tokens, palette, color, ThemeProvider, fonts
  utils/                  toast, haptics, keyboard, money, motion, debounce, ...
  assets/images.ts        every image the app require()s
src/types/                ambient module declarations (fonts, images)
src/features/<feature>/   only the subfolders it needs, never empty ones
  api/<feature>.api.ts    network calls
  mappers/<feature>.mapper.ts   server data to app models (toUser, toVehicle)
  hooks/useXxx.ts         one hook (or provider + hook) per file; .tsx only if it has JSX
  types/<feature>.types.ts      DTOs, models, unions
  constants/<feature>.constants.ts   copy, timeouts, lengths, route hrefs; no UI imports
  utils/<topic>.ts        pure rules (contact.ts, startRoute.ts, form.ts)
  screens/                screen components (default exports)
  components/             UI used only by this feature (default exports)
  index.ts                public exports; src/app and other features import only from here
tests/<area>/*.test.ts(x) all tests, importing via @/ aliases
```

Features today: app-update, auth, charging, client-config, dev (non-production tools), fleet,
history, home (tab bar), notifications, profile, setup, stations, vehicles, wallet.

## File rules and naming

| Thing             | Rule                                        | Example                              |
| ----------------- | ------------------------------------------- | ------------------------------------ |
| Screens           | PascalCase, `Screen` suffix, default export | `LoginScreen.tsx`                    |
| Feature component | PascalCase, default export                  | `OtpInput.tsx`                       |
| Shared component  | `App` prefix, default export                | `AppButton.tsx`                      |
| API file          | `<feature>.api.ts`, exports `<feature>Api`  | `auth.api.ts` -> `authApi`           |
| Mapper file       | `<feature>.mapper.ts`, exports `toX`        | `auth.mapper.ts` -> `toUser`         |
| Types file        | `<feature>.types.ts`                        | `vehicles.types.ts`                  |
| Constants file    | `<feature>.constants.ts`                    | `setup.constants.ts`                 |
| Hook file         | `useXxx.ts`, named export                   | `useOtpForm.ts`                      |
| Endpoints         | `ENDPOINTS.DOMAIN.ACTION`                   | `ENDPOINTS.VEHICLES.MODELS(brandId)` |

- Components and screens use `export default`. Hooks, api objects, mappers, utils, providers,
  constants and types use named exports.
- Barrels re-export defaults by name: `export { default as AppButton } from './AppButton';`,
  so callers write `import { AppButton } from '@/shared/components'`.
- Images are registered in src/shared/assets/images.ts and used as `images.logo`. Never
  `require()` an image inside a component.
- Icons: lucide-react-native only (connector icons are the SVGs in shared/components/connectors).
- Keep files short. Past about 300 lines, split the screen into feature components. Don't
  split a shorter file only to make it smaller.

## Code style

Prettier (.prettierrc): `singleQuote`, `trailingComma: all`, `printWidth: 100`,
`arrowParens: avoid`. ESLint enforces the import order below (`npx expo lint --fix` sorts it).

- Components, providers and hooks are arrow-function consts:
  `const AppCard = ({ title }: AppCardProps) => { ... }`. Pure helpers may stay `function`.
- Props use a `type` named `<Component>Props`, declared right above the component. Use `type`
  for all data shapes (`interface` only for module augmentation).
- Component file order: imports -> props type -> component -> `export default` ->
  `StyleSheet.create` at the bottom.
- Static styles go in `StyleSheet.create` at the bottom of the file, using the static tokens
  (`space`, `radius`, `layout`, `icon` from `@/shared/theme`). Inline stays only for theme
  colours, the theme font, and values that depend on props, state or insets, as the second
  array item: `style={[styles.card, { backgroundColor: t.colors.surface }]}`. A prop-driven
  variant is a second style (`compact ? styles.compact : styles.regular`), not an inline object.
- Spacing comes from `space`. Use `space.half` (2) for the tight gap between a title and its
  caption, never `space[1] / 2`. An odd one-off size (36, 52, ...) is a named constant at the
  top of the file with a short comment saying why.
- A tinted box for a state the user should notice (success, warning, error, info) is
  `AppNotice` from the kit; don't build one per screen.
- Forms: react-hook-form + zod; the schema lives in the feature's `utils/`. Show a field's
  error once it has been touched (`mode: 'onTouched'`) unless the screen has a reason not to.
- Import order, with a blank line between groups (ESLint `import/order` enforces it):
  1. react, react-native
  2. third-party libraries
  3. @/shared/components (and `./App*` inside the kit)
  4. other features (@/features/\*) and this feature's components
  5. @/shared/theme
  6. @/core, @/shared/utils, @/shared/assets, @brand
  7. relative imports: this feature's hooks, api, constants, types and utils
- Early returns instead of nested if/else. A blank line between logical blocks in a function.
- Providers follow one pattern: `createContext<XContextType | undefined>(undefined)`, every
  action in `useCallback`, the value in `useMemo`, and a `useX` hook that throws when used
  outside the provider.
- React Compiler is on, so new non-provider code doesn't add `useMemo`/`useCallback` unless a
  function is an effect dependency or a `useRequest` loader, or a measurement shows a need.
  Keep the existing ones until we verify which files the compiler actually compiles.
- Hooks return a flat object of state + handlers and guard against double submits
  (`if (pending) return;`).
- Write code that reads as hand-written. No JSDoc on every function, constant or prop.
- Comment only a non-obvious "why", in one short line. TODO(backend|phase-x) markers stay.
- No classes, not even for errors. Use functions, hooks and plain objects. A custom error is
  `Object.assign(new Error(msg), { name, ...fields })` plus an `isX` guard (see `apiError` in
  src/core/api.ts).

## Git and workflow

- One branch per phase, cut from `main`: `phase-<n>-<topic>` (or `feat/`, `fix/` for work
  outside a phase). Never commit on `main` directly.
- Before writing code for a phase, reply with a short plan: files to create, libraries to add,
  open questions. Wait for approval unless the phase prompt already gives the exact steps.
- Work in small commits. Before every commit run `npx tsc --noEmit`, `npx expo lint` and
  `npx jest`; all three must pass.
- Commit messages: Conventional Commits, `type(scope): summary` in the imperative, one change
  per commit, subject under about 72 characters. Types: feat, fix, refactor, chore, docs, test.
  No `Co-Authored-By` or "Generated with" lines.
- Never merge, push or open a PR until the owner says "merge" (or asks for it).
- When the blueprint marks something "confirm with backend", implement behind a clearly named
  constant and list it in docs/OPEN_QUESTIONS.md instead of guessing silently.
- At the end of a phase, update docs/PROGRESS.md (done, deviations, open questions, what to
  test on a device) and docs/SPEC.md if a screen or route changed.

## Writing style (docs, reports, PR text)

- Plain, short sentences. Say what changed and why; skip filler.
- Back every claim with a file path (and line when it helps). Say "not found" or "not
  verified" instead of guessing.
- Report test results as they are, with counts. List what still needs a device check.
- Dates are absolute (2026-12-08), never "yesterday" or "last week".
