# Student Nest web

Student Nest is a broker-free marketplace where students in Indian cities find rooms and PGs near their college and deal directly with owners. This repository is the web app for both sides: students search and apply, and owners manage listings and requests.

**Live demo:** https://student-nest.live

Use **Try as a student** or **Try as an owner** to sign in without an account. The demo accounts are shared, so other visitors can see what you change. The demo API runs on a free tier and sleeps when idle, so the first request can take up to a minute.

![Home page with the campus search and city directory](docs/screenshots/home.jpg)

## Features

For students:

- Search rooms by city, budget, room type, gender policy and amenities. Filters live in the URL, so a search can be shared and the back button works.
- Browse results as a list or on a map, with approximate pins until an owner grants access to the address.
- Save rooms, apply to book, request a tour and negotiate the rent in private messages.
- Fill in a roommate profile and get ranked matches with reasons.

For owners:

- Create a listing with photos, submit it for review, and pause or resume live listings.
- Approve or decline booking applications and handle tour requests.
- See listing analytics and reply to messages.

For both: email code sign-in, profile editing, owner identity verification, light and dark themes, and layouts that work on a phone.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 and shadcn/ui on Base UI
- TanStack Query for server data
- Firebase Auth, signed in with a custom token after an emailed code
- API types generated from an OpenAPI file with openapi-typescript
- Vitest and Testing Library, with GitHub Actions for CI

## Setup

You need Node.js 24 (what CI uses; 22.22 or newer also works) and npm.

```bash
git clone https://github.com/ronak-kumar-sing/student-nest-frontend.git
cd student-nest-frontend
cp .env.example .env.local
npm ci
npm run dev
```

The app runs on http://localhost:3001.

Listings, sign-in and every other data feature need a running Student Nest API at `NEXT_PUBLIC_API_URL`. The API is a separate service and is not part of this repository. Its contract is in [`docs/api/openapi.json`](docs/api/openapi.json). Without it you can still run the checks below and build the app, and pages that load data show an error state. Use the live demo to try the full product.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same four commands on every pull request and on `main`.

## Environment variables

Copy `.env.example` and change what you need. The values below are placeholders for local development, not secrets. `NEXT_PUBLIC_` values are built into the browser bundle, so never put a secret in one.

| Variable | Description | Placeholder |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | API base URL | `http://localhost:3000` |
| `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST` | Firebase Auth emulator. Leave empty to use real Firebase Auth | `localhost:9099` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID | `student-nest-dev` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key. Any text works with the emulator | `any-non-empty-string-for-emulator` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional browser key for the Maps JavaScript API | empty |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Map ID for advanced markers | `DEMO_MAP_ID` |
| `NEXT_PUBLIC_ANDROID_APK_URL` | Optional replacement for the Android preview download link | empty |

Maps are optional. To turn them on, [restrict the browser key](https://developers.google.com/maps/api-security-best-practices) to the Maps JavaScript API and your own website origins, and use your own [map ID](https://developers.google.com/maps/documentation/javascript/advanced-markers/start) in production. Lists and listing pages work without a key.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on port 3001 |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate Next.js types, then `tsc --noEmit` |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run gen:api` | Regenerate `src/lib/api/schema.d.ts` from `docs/api/openapi.json` |

## Routes

| Route | Who | Page |
| --- | --- | --- |
| `/` | Anyone | Search, city directory, latest rooms |
| `/rooms` | Anyone | Results as a list or map |
| `/rooms/[id]` | Anyone | Photos, location, reviews, apply, tour, negotiate |
| `/login` | Anyone | Email code sign-in, sign-up and demo sign-in |
| `/saved`, `/bookings` | Students | Saved rooms and booking applications |
| `/owner/listings`, `/owner/listings/new` | Owners | Manage and create listings |
| `/owner/requests` | Owners | Booking and tour requests |
| `/owner/analytics` | Owners | Listing analytics |
| `/messages` | Signed in | Rent negotiation and chat |
| `/roommates`, `/roommates/requests` | Signed in | Roommate matching and requests |
| `/profile` | Signed in | Profile and verification |
| `/checkout` | Students | Razorpay test-mode payment for an approved booking |

## Project layout

```text
docs/              API contract, design notes, screenshots, interview guide
src/app/           Routes, layouts, loading and error boundaries
src/components/    Feature components and UI primitives
src/lib/api/       Typed API client and generated types
src/lib/auth/      Session, sign-in and page guards
```

## Known limitations

- Applying to book needs a verified phone number, and the web app has no phone verification step yet. New accounts see a message that says so. The demo student is already verified.
- Payments run in Razorpay test mode only. No real money moves.
- There are no browser end-to-end tests in CI yet. Tests cover components and helpers.

## Screenshots

Taken from a local run with seeded sample data. The seeded listings have no real photos, so they show an illustration labelled "Photo unavailable".

| Search results | Room page |
| --- | --- |
| ![Rooms in Indore with filters](docs/screenshots/rooms.jpg) | ![Room page with the apply panel](docs/screenshots/room-detail.jpg) |

| Saved rooms | Owner listings |
| --- | --- |
| ![Saved rooms list](docs/screenshots/saved.jpg) | ![Owner listing dashboard](docs/screenshots/owner-listings.jpg) |

| Phone width | Dark mode |
| --- | --- |
| ![Home page on a phone](docs/screenshots/home-phone.jpg) | ![Search results in dark mode](docs/screenshots/rooms-dark.jpg) |

## More

- [Design notes](docs/DESIGN.md) and [artwork prompts](docs/ARTWORK.md)
- [Interview and architecture guide](docs/INTERVIEW.md)
