# Student Nest web

**Live demo:** https://student-nest.live (also https://student-nest-web.vercel.app; API: https://student-nest-api-epba.onrender.com). It runs on free tiers: the API sleeps after about 15 idle minutes, so the first request after that can take up to a minute. Sign in with your own email; the 6-digit code arrives by email.

Student Nest is a broker-free marketplace where students in Indian cities find rooms and PGs near their college and deal directly with verified owners. This repository contains the Next.js web application for students to search, save, and apply to book listings, and for owners to see the status of their listings.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui on Base UI primitives
- Remix Icon via @remixicon/react
- Motion for React with reduced-motion support
- qrcode.react for the Android download code
- TanStack Query
- Firebase Auth (JS SDK, email OTP via custom tokens)
- openapi-typescript generated API types
- Vitest and Testing Library

## Prerequisites and local setup

1. Run the backend (`student-nest-backend`) on http://localhost:3000 with its Firebase emulators (Auth on localhost:9099, Firestore on 8080, Storage on 9199, project `student-nest-dev`) and seeded data (Indore, Bhopal and Pune listings). The backend's `CORS_ORIGINS` must include `http://localhost:3001`. Search is public, so `/` and `/rooms` work without signing in (`GET /v1/search/rooms` needs a `city` or `near`).
2. Copy the environment configuration:
   ```bash
   cp .env.example .env.local
   ```
3. Install dependencies:
   ```bash
   npm ci
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3001 in your browser.

### Signing in locally

The web app signs in with an emailed 6-digit code. With `DEV_OTP_BYPASS=true` in the backend's emulator setup, any email address ending in `@test.studentnest.app` (for example `asha@test.studentnest.app`) accepts the code `000000`, and no email is sent. A new address goes through sign-up, where you pick student or owner and enter your name. This bypass only works against the emulators and is refused in production.

### Demo accounts

When the API runs with demo mode on, `/login` and the home page show "Try as a student" and "Try as an owner"; the accounts are shared and reset from time to time.

### Negotiation and test checkout

Use **Negotiate rent** on a room page to start a private conversation. Either side can counter, accept or decline. The owner confirms the monthly rent when approving the booking. Chat messages alone never update a booking.

For test checkout, set `RAZORPAY_PUBLIC_KEY` (a Test Mode ID beginning with `rzp_test_`) and `RAZORPAY_SECRET_KEY` in the **backend** environment. Keep the secret out of web and mobile builds. Restart the API. Sign in as the student who owns an approved booking and open its test checkout. The API chooses the agreed deposit or, if none is due, one month's agreed rent. A verified test payment leaves booking status unchanged. The Android app opens `/checkout?booking=<id>` on its configured `EXPO_PUBLIC_WEB_URL` and may require a separate web sign-in.

### Android download

The homepage button and desktop QR code use the same public APK URL. To replace an expired or superseded preview, set `NEXT_PUBLIC_ANDROID_APK_URL` to the HTTPS download URL and rebuild the site. Use the stable artifact URL without signed storage parameters.

## Environment variables

| Variable | Description | Default |
| --- | --- | --- |
| NEXT_PUBLIC_API_URL | Backend API base URL | http://localhost:3000 |
| NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST | Host and port for the Firebase Auth emulator; leave empty to use real Firebase Auth | localhost:9099 |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID | Firebase project ID | student-nest-dev |
| NEXT_PUBLIC_FIREBASE_API_KEY | Firebase API key (any non-empty string for the emulator) | any-non-empty-string-for-emulator |
| NEXT_PUBLIC_GOOGLE_MAPS_API_KEY | Browser key for the Maps JavaScript API | Empty |
| NEXT_PUBLIC_ANDROID_APK_URL | Optional replacement for the download link | [GitHub Android preview](https://github.com/ronak-kumar-sing/student-nest-mobile/releases/download/v1.0.0-preview.20261219/Student-Nest-Android-preview.apk) |
| NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID | JavaScript map ID for advanced markers | DEMO_MAP_ID |

### Room maps

Add the browser key to `.env.local` before starting or building Next.js. [Restrict it](https://developers.google.com/maps/api-security-best-practices) to the Maps JavaScript API and allowed websites, including `http://localhost:3001` for local testing. Use your own [map ID](https://developers.google.com/maps/documentation/javascript/advanced-markers/start) in production. These public settings are embedded at build time.

Choose **Map** on the rooms page or **View on map** on a listing. Maps load on demand. Search pins use approximate public locations. Only a listing whose API response grants address access can display an exact pin. The list and listing details work without a map key.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server on port 3001 |
| `npm run build` | Build the application for production |
| `npm start` | Start the production server on port 3001 |
| `npm run lint` | Run ESLint code checks |
| `npm run typecheck` | Run TypeScript type checks (`tsc --noEmit`) |
| `npm test` | Run test suite once with Vitest |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run gen:api` | Regenerate `src/lib/api/schema.d.ts` from `docs/api/openapi.json` (copy the latest `docs/api/openapi.json` from the backend first) |

## Routes

| Route | Description |
| --- | --- |
| `/` | Campus search, city directory, latest rooms and roommate matching |
| `/rooms` | List and map views with URL-synced filters |
| `/rooms/[id]` | Room photos, location map, save and booking actions |
| `/login` | Email code sign-in and sign-up flow |
| `/saved` | Saved rooms list for student accounts |
| `/bookings` | Booking applications list for student accounts |
| `/owner/listings` | Property management for owner accounts |
| `/profile` | Your profile, verification status, edit details, become an owner, sign out |
| `/roommates` | Roommate profile wizard and ranked matches |
| `/roommates/requests` | Incoming and outgoing roommate requests |

## Folder overview

```text
docs/
├── api/
│   └── openapi.json          # Copied OpenAPI contract from backend
└── DESIGN.md                 # Current web design and previous handbill concept
src/
├── app/                      # Next.js App Router routes, layouts, and loading/error/not-found boundaries
├── components/
│   ├── handbill/             # Handbill card, tear-off strip, and status chip components
│   ├── rooms/                # Room list row, filters, search form, and detail views
│   ├── site/                 # Shared site header and footer components
│   ├── states/               # Reusable loading skeleton, empty state, and error state components
│   └── ui/                   # Base UI primitives styled with shadcn
└── lib/
    ├── api/                  # Typed fetch client, API error envelope handling, and generated schema
    ├── auth/                 # Auth context, email OTP flow, and role route guards
    ├── firebase.ts           # Firebase SDK client initialization and emulator wiring
    └── search-params.ts      # Search parameter serializing and parsing utilities
```

## Known limitations

- Applying to book (`POST /v1/bookings`) requires a verified phone number. Phone verification (Firebase Phone Auth) is not built in either client yet, so new test accounts get `PHONE_REQUIRED`, which the web app shows as a clear message.
- Owners cannot create or edit listings on the web yet. `/owner/listings` shows the owner's listings and their status only (seeded owners have listings).
- Listing photos are served by the Storage emulator in local development (http://localhost:9199); a missing photo falls back to a placeholder.

## Design

See [docs/DESIGN.md](docs/DESIGN.md) for the visual direction, colour tokens and responsive layouts. The website illustrations are documented in [docs/ARTWORK.md](docs/ARTWORK.md).

## Screenshots

Taken from a local run against the NestJS API and Firebase emulators with seeded data. The seed script uploads solid colour placeholders. The website labels those listings with “Photo unavailable” and a room illustration.

| Home | Search results |
| --- | --- |
| ![Campus search and city directory](docs/screenshots/home.jpg) | ![Rooms in Indore, list layout with filters](docs/screenshots/rooms.jpg) |

| Room detail with the apply panel | Saved rooms |
| --- | --- |
| ![Room detail and apply-to-book panel](docs/screenshots/room-detail.jpg) | ![Saved rooms list](docs/screenshots/saved.jpg) |

| Phone width | Dark mode |
| --- | --- |
| ![Home page at 390px wide](docs/screenshots/home-phone.jpg) | ![Search results in dark mode](docs/screenshots/rooms-dark.jpg) |

Before this refinement the repo was the create-next-app starter page:

![The original starter page](docs/screenshots/before-home.jpg)

An interview and architecture guide is in [`docs/INTERVIEW.md`](docs/INTERVIEW.md).
