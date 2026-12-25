# Student Nest web: interview guide

Plain-English notes for explaining the web client. Facts were checked against this repository on 2026-12-25.

## 30-second version

This is the Next.js 16 web app for Student Nest, a broker-free room marketplace for students. Students search rooms by city with filters kept in the URL, save a room, apply to book, request a tour and negotiate rent. Owners create listings and handle requests. Sign-in is by emailed code. The app talks to a NestJS API using TypeScript types generated from the API's OpenAPI file.

## 2-minute version

Students searching for a room want to compare rent fast, so the results page is a list where the rent is the biggest thing in each row, not a grid of identical cards. Filters (city, budget, room type, gender policy, amenities, sort) live in the URL. A search can be shared or bookmarked, and the back button works. Typing in a filter updates the URL straight away, but the API is only called once typing pauses for 400 ms, because guests are rate-limited to 60 searches a minute.

Data fetching uses TanStack Query in the browser. The login token only exists there, and the API personalises results (for example whether each room is saved). Each query's cache key includes the signed-in user's id, and queries wait until Firebase has restored the session, so a guest's cached results are never shown to a signed-in user.

Sign-in: enter an email, get a 6-digit code, and the API returns a Firebase custom token. New users then pick "student" or "owner" and give their name. All API errors come back as `{ error: { code, message } }`, and the app maps codes to plain messages.

Design: an illustrated walk home from campus behind the search form, navy and gold for the main actions, Newsreader headlines and DM Sans everywhere else. It has a system dark mode and respects reduced motion. See [DESIGN.md](DESIGN.md).

## Problem and users

Students aged 18–24, mostly on phones, comparing rooms near their college in Indore, Bhopal and Pune. Owners who list rooms and answer requests.

## Architecture

```mermaid
flowchart LR
  U[Browser] --> N[Next.js App Router pages<br/>src/app]
  N --> Q[TanStack Query hooks<br/>in components]
  Q --> C[Typed API client<br/>src/lib/api/client.ts]
  C -- "Bearer Firebase ID token" --> API[(NestJS API /v1)]
  N --> A[Auth provider<br/>src/lib/auth/auth-provider.tsx]
  A --> FB[Firebase Auth JS SDK<br/>src/lib/firebase.ts]
  C -. types from .-> O[docs/api/openapi.json<br/>-> schema.d.ts]
```

## One request, screen to database and back: saving a room

1. **Click.** On `/rooms`, the heart in `src/components/rooms/room-row.tsx` flips immediately, an optimistic update.
2. **API call.** `addFavorite(id)` in `src/lib/api/index.ts` calls `PUT /v1/favorites/{id}`. `src/lib/api/client.ts` attaches `Authorization: Bearer <ID token>` from the Firebase user.
3. **Backend.** The API checks the token and the student role. `FavoritesService.add` writes `users/{uid}/favorites/{id}` in a Firestore transaction, so saving twice is harmless. The full trace is in the backend guide.
4. **Response.** On success, the component invalidates the `favorites`, `rooms` and `property` queries, so the Saved page and the room page agree. On failure, the heart flips back and a toast explains the problem.

## Why each main technology, and one alternative

| Choice | Why | Alternative |
| --- | --- | --- |
| Next.js 16 App Router | Routing, metadata, loading and error boundaries per route, production build | Vite + React Router: lighter, but you build those yourself |
| TanStack Query | Caching, retries, pagination and optimistic updates with little code | SWR: smaller, fewer mutation tools |
| openapi-typescript | Types come from the API contract, so a renamed field breaks the build, not production | Hand-written types that drift |
| Firebase Auth JS SDK | The API issues Firebase custom tokens; the SDK refreshes ID tokens | NextAuth: would need its own session layer next to Firebase |
| Tailwind 4 + shadcn (Base UI) | Accessible primitives (dialog, sheet, checkbox) that the project owns | A component library such as MUI: faster start, harder to make distinctive |
| Vitest + Testing Library | Fast tests that share the Vite transform | Jest: also fine, slower setup with ESM |

## Hard problems solved

- **A redirect that left the site.** `?next=%2F%09%2Fevil.example` passed a "starts with one slash" check, but browsers drop tabs and newlines from URLs, so it became `//evil.example`. `safe-next.ts` now rejects control characters and backslashes, then parses the value and requires the same origin.
- **Skeletons that never finished.** A signed-in user with the wrong role, or whose profile request failed, saw a loading state forever because `ready` stayed false. The guard hook now returns `wrongRole` and `accountError` separately, and pages check them before the loading state.
- **A date that was yesterday.** The move-in date used the UTC day, so from 00:00 to 05:30 in India the form offered yesterday and the API refused it. Dates now come from the `Asia/Kolkata` calendar day.

- **New accounts got stuck.** The API answers `403 PROFILE_REQUIRED` (not 404) for a signed-in user who hasn't finished signup. The app only looked for 404, so new users skipped the "choose role and name" step and every later call failed. Found by running the sign-up flow in a browser against the real API, not by unit tests. Fixed in `src/lib/auth/auth-provider.tsx`, with a test added.
- **Wrong "saved" state.** Room details were fetched before Firebase restored the session, so they were cached as a guest response without `isFavorite`. Fixed by keying queries by user id and waiting for auth.
- **Photo placeholder covered the page.** An absolutely positioned image had no positioned parent on the Saved and owner-listings pages.
- **A shadcn CLI quirk.** Generated components imported `cn` from a separate npm package that ignores the custom Tailwind type scale, silently dropping classes. They were pointed back to the local helper.

## 15 likely interview questions

1. **Why keep filters in the URL?** Shareable links, a working back button, and the page can be rebuilt from the URL alone.
2. **Why debounce the search?** To avoid one API call per keystroke and stay under the guest rate limit. The URL still updates on every keystroke.
3. **Server or client components?** Pages are Server Components that only export metadata. Data is fetched in the browser because the token lives there and results are personalised.
4. **How do you protect pages?** `use-require-auth` sends signed-out users to `/login?next=…`. `safe-next.ts` only allows same-origin paths, so `next` can't redirect to another site. The API still checks the role on every request, because a client guard is only for the user interface.
5. **What is an optimistic update?** Change the UI first and roll back if the server says no. It makes the heart feel instant.
6. **How do you handle errors?** The API error envelope becomes an `ApiError` with a `code`, and codes map to messages in `src/lib/api/errors.ts`. Network failures get their own message.
7. **How do you keep types in sync with the backend?** Copy `openapi.json` from the backend and run `npm run gen:api`.
8. **How did you make it accessible?**
   - Labelled inputs, with `fieldset` and `legend` for grouped filters.
   - A visible focus ring.
   - Keyboard-operable dialogs.
   - Contrast checked to AA.
   - Reduced motion respected.
9. **Why this visual direction?** It comes from how broker-free renting already works offline. The alternative, a map-first layout, was rejected because it hides the price-first scanning students do and needs map API keys.
10. **How does pagination work?** Cursor-based "Show more rooms" with `useInfiniteQuery`. The API returns `nextCursor` and `hasMore`.
11. **What do you test?** The API client (token header, error envelope, network error), search-param parsing, safe redirects, dates, formatters, the sign-in state, and component behaviour such as booking, demo sign-in, owner flows and role guards. Run `npm test` for the current count.
12. **How does sign-in work?** Email, then a code, then a custom token, then `signInWithCustomToken`. For new users, `POST /v1/auth/signup` follows and the token is force-refreshed to pick up the role claim.
13. **Why can't users apply to book from the web?** The API requires a verified phone, and phone verification isn't built in either client yet. The app explains this instead of failing silently.
14. **How is it deployed?** On Vercel. `NEXT_PUBLIC_API_URL` and the Firebase settings are set in the project, and the emulator host is left empty.
15. **What would you add next?** Phone verification, real listing photos in the demo, and browser end-to-end tests with Playwright in CI.

## Current limits

- No phone verification on the web, so a new account can't apply to book.
- Sample listings have no real photos, so rooms show a labelled illustration.
- No browser end-to-end tests in CI.
- Payments are Razorpay test mode only.

## Resume bullets (check each one against the code before you use it)

- Built a Next.js 16 and TypeScript web app for a broker-free student room marketplace: URL-synced search, list and map views, booking and tour requests, rent negotiation, roommate matching and owner tools, on types generated from an OpenAPI file.
- Implemented Firebase sign-in with emailed codes and custom tokens, optimistic save and unsave with TanStack Query, and query caching scoped to the signed-in user.
- Fixed an open redirect, endless loading states for wrong-role users and a time-zone date bug, with a regression test for each, and added CI for lint, type checks, tests and build.

## How it was built

This app was built with AI coding agents under the owner's direction. Say so if asked. Before you use it on a resume, read `src/lib/api`, `src/lib/auth` and `src/components/rooms` until you can explain each file, and be ready to say which decisions were yours.
