# Student Nest web design

The website opens on an illustrated walk home from campus. The sky gives the search form a quiet backdrop. The design takes cues from the centered navigation and visual browsing on [GetLayers](https://www.getlayers.ai/) and the residential setting of [Kaleta](https://www.getlayers.ai/layer/kaleta). Student Nest uses its own [illustrations](ARTWORK.md) and layouts.

## Current design

- Use Newsreader for the campus and roommate headlines. DM Sans carries navigation, forms, listing data and section headings.
- Navy `#101B35` and gold `#FFCA52` mark the main actions. The light canvas uses `#FAFAF8` with white cards. In dark mode the canvas and cards use `#0D162A` and `#15213A`. See [globals.css](../src/app/globals.css) for the full palette.
- On phones, the search form groups city and maximum rent, with a full-width college or locality field. On desktop, all fields sit in a single row. Search filters persist in the results URL.
- The city directory reads counts from the API. The homepage shows the latest rooms for the chosen city. Only Indore uses the initial server-rendered results.
- Listing photos come from owners. Missing photos and the seed script’s solid colour images get a labeled illustration. The detail page keeps the exact address private until access is granted.
- Navigation follows the signed-in role. On small screens the menu and room filters open in separate sheets. Keyboard focus, reduced motion and system dark mode apply across the site.

## Earlier design record

The original handbill design is retained below for context. Its homepage layout, typography, colour values and motion rules describe the previous version. Some account and status components still use its paper and ink tokens.

<details>
<summary>Original handbill design</summary>

# Design record: Handbill

## Concept
The design is built around "Handbill": the offline photocopied "room available" notices taped near college gates with tear-off strips carrying the owner's phone number. The site borrows that single physical idea and keeps everything else quiet, structured, and disciplined.

In Indian university cities like Indore, Bhopal, and Pune, student rental housing operates through offline noticeboards and street light poles rather than high-commission broker offices. Students aged 18 to 24 look for rooms or PGs directly outside campus gates, prioritizing rent price and neighborhood proximity. The physical tear-off strip represents immediate, unmediated access to the property owner. Adapting this mechanic creates an intuitive, authentic interface that reflects how students actually find housing: scanning essentials quickly, pulling owner contact details directly, and skipping middleman fees or visual clutter.

## Colour tokens
The palette reflects physical paper notices and ballpoint ink. Slips of coloured photocopy paper indicate individual listings and their current status, rather than acting as decorative background washes.

| Token name | Light hex | Dark hex | Role |
| --- | --- | --- | --- |
| paper | #F3F4F1 | #0E1117 | Page background: cool photocopy grey-white in light mode, deep obsidian in dark mode |
| card / surface | #FAFBF8 | #161B22 | Elevated cards, filter rail, modals, and list containers (warm slate in dark mode) |
| ink | #1A1D24 | #E9EBEF | Primary text and headings |
| ballpoint | #2340A8 | #60A5FA | Primary actions, links, focus ring (cobalt in dark mode with #0E1117 button ink) |
| marigold | #F6C445 | #2A2110 | Coloured photocopy paper for handbills, status chips, and ticket stubs (amber #F59E0B border and #FDE68A text in dark mode) |
| pink-slip | #F4A6C0 | #2D1520 | Coloured photocopy paper for handbills and status chips (#F472B6 border and #FBCFE8 text in dark mode) |
| mint-slip | #A8DCC9 | #0E2920 | Coloured photocopy paper for verified/approved chips (#34D399 jade border and #A7F3D0 text in dark mode) |
| jade-accent | #047857 | #34D399 | Verified owner/student trust badges and positive metric deltas |
| star-amber | #B45309 | #F59E0B | Rating stars and breakdown bars |
| muted | #5B6170 | #9EA3B0 | Secondary text, captions, and subtle labels |
| hairline | #D5D8DE | #2D333B | Decorative borders and dividers |
| control-border | #7A808C | #7D8590 | Form control borders (meets 3:1 non-text contrast) |

Coloured photocopy slips (marigold, pink-slip, mint-slip) are strictly reserved for handbill listing surfaces, privacy/KYC notice banners, tear-off ticket stubs, and status chips; they are never applied as page backgrounds or gradient fills. In dark mode, slips pair deep tinted surfaces with high-contrast pastel ink (`--marigold-ink`, `--pink-slip-ink`, `--mint-slip-ink`) and bright hairline accents (`#F59E0B`, `#F472B6`, `#34D399`) so every slip, ticket stub, and 404 card stays crisp rather than muddy or washed out.

These tokens are mapped onto shadcn semantic tokens (`--background`, `--foreground`, `--card`, `--primary`, `--ring`, `--border`, and related variables) alongside `color-scheme: light dark` in `src/app/globals.css` and `src/app/layout.tsx`.

### Contrast

| Pair | Ratio | WCAG |
| --- | --- | --- |
| Light: ink #1A1D24 on paper #F3F4F1 | 15.28:1 | AA (and AAA) text |
| Light: muted #5B6170 on paper #F3F4F1 | 5.61:1 | AA text |
| Light: ballpoint #2340A8 on paper #F3F4F1 (links, focus ring) | 8.03:1 | AA text |
| Light: white on ballpoint #2340A8 (primary buttons) | 8.86:1 | AA text |
| Light: ink on marigold #F6C445 | 10.36:1 | AA text |
| Light: ink on pink-slip #F4A6C0 | 8.88:1 | AA text |
| Light: ink on mint-slip #A8DCC9 | 11.04:1 | AA text |
| Light: destructive #B91C1C on paper | 5.86:1 | AA text |
| Light: star-amber #B45309 on paper | 4.55:1 | AA text & UI |
| Light: jade-accent #047857 on paper | 4.97:1 | AA text & UI |
| Light: control border #7A808C on paper (inputs) | 3.59:1 | AA non-text (1.4.11) |
| Dark: ink #E9EBEF on obsidian paper #0E1117 | 15.83:1 | AA (and AAA) text |
| Dark: ink #E9EBEF on slate card #161B22 | 14.49:1 | AA (and AAA) text |
| Dark: muted #9EA3B0 on #0E1117 / #161B22 | 7.49:1 / 6.85:1 | AA text |
| Dark: cobalt #60A5FA on #0E1117 / #161B22 | 7.43:1 / 6.80:1 | AA text |
| Dark: obsidian #0E1117 on cobalt #60A5FA (primary buttons) | 7.43:1 | AA text |
| Dark: marigold-ink #FDE68A on marigold #2A2110 | 12.74:1 | AA text |
| Dark: marigold border #F59E0B on #0E1117 / #2A2110 | 8.80:1 / 7.39:1 | AA non-text (1.4.11) |
| Dark: pink-slip-ink #FBCFE8 on pink-slip #2D1520 | 12.25:1 | AA text |
| Dark: mint-slip-ink #A7F3D0 on mint-slip #0E2920 | 12.07:1 | AA text |
| Dark: jade-accent #34D399 on #0E1117 / #0E2920 | 9.83:1 / 8.05:1 | AA text & UI |
| Dark: destructive #FF6B6B on #0E1117 / #161B22 | 6.81:1 / 6.23:1 | AA text |
| Dark: control border #7D8590 on #0E1117 / #161B22 | 5.07:1 / 4.64:1 | AA non-text (1.4.11) |

Measured with the WCAG 2.x relative-luminance formula. Muted text on a light slip fails (#5B6170 on marigold is 3.81:1), so text on slips always uses the slip's dedicated ink token (`--marigold-ink`, `--pink-slip-ink`, `--mint-slip-ink`). The hairline (#D5D8DE light / #2D333B dark) is used only for decorative dividers, never as the only boundary of a form control.

## Typography
Typography balances personality in headings with maximum readability on mobile screens.

- Headings: Bricolage Grotesque (variable font, set large and tight). Weight contrast serves as the primary expressive element across sections.
- Body and UI: Atkinson Hyperlegible Next. Chosen specifically for legibility on phones.

### Type scale
- 72px: Home hero primary headline ("Rooms near your college, straight from the owner")
- 44px: Prominent display headings and major page headers
- 28px: Section headings, dialog and sheet titles, room detail page titles
- 20px: Section subheadings, card titles, key listing rent highlights in list rows
- 16px: Base body text, form input fields, primary table and list details
- 14px: Captions, status chips, secondary metadata, helper text

### Typographic rules
- Body text line length must stay under 75 characters (75ch).
- No monospace labels or tags in standard UI.
- No all-caps eyebrows or uppercase tracked section labels.
- No accenting a single headline word with colour or italics.

## Layout
The layout uses a left-aligned structure with generous whitespace, a 12-column grid at desktop, and a single column on mobile, fully responsive down to 360px viewport widths.

### Home hero
The left side features the primary display headline ("Rooms near your college, straight from the owner") alongside the main search form (city, optional college or locality, budget). The right side displays three real listings from the API styled as physical handbills: slightly rotated paper slips in marigold, pink, and mint, each held with a pin graphic and terminating in a perforated tear-off strip reading "Contact owner". Small screens show one handbill below the search form.

### Search results (/rooms)
Results display as a vertical list rather than an identical grid of cards. Each row contains:
- Listing photograph on the left.
- Room title, locality, and key facts in the middle.
- Rent formatted as the largest, most prominent number in the block.
- Perforated tear-off strip on the right edge housing the "Contact owner / view" affordance. Only this action element uses the tear-off strip.

Search filters sit in a dedicated desktop sidebar and open inside a slide-out sheet on mobile devices. All filter states synchronize bidirectionally with URL query parameters.

The list opens by default. The Map switch adds `view=map` to the URL and shows monthly rents at the approximate public coordinates of the loaded results. Selecting a pin highlights it in marigold and updates the preview below the map. Previous and next buttons reach rooms whose pins overlap. Both views share the same filters and pagination.

### Room detail (/rooms/[id])
- View on map switches the gallery to a Google map. A shaded 400 m circle indicates the approximate area until the API grants access to the exact location.
- Responsive photo gallery showcasing exterior and interior shots; missing or failed photos render an editorial architectural blueprint grid with the room-type badge instead of an empty box.
- Location privacy notice banner explaining that exact street address and pin coordinates unlock automatically after booking approval or confirmed tour (with unlocked details shown once `addressRevealed` is true).
- Prominent rent display block.
- Property facts formatted as an accessible definition list (`<dl>`, `<dt>`, `<dd>`).
- Available amenities displayed as plain text chips without decorative icons.
- Verified tenant reviews section with overall and category averages, star distribution bars, sort toggle (`recent` / `helpful`), owner replies, and helpful voting.
- Sticky application panel on desktop viewports providing immediate booking access (`Apply to book`) and tour scheduling (`Request tour` modal with IST 30-minute slot selection).

### Search autocomplete & facets (/rooms, /)
- City selectors across home search, room filters, profile editing, and the roommate wizard dynamically load `GET /v1/search/cities` with static `Indore / Bhopal / Pune` fallbacks.
- Search keyword inputs include a debounced accessible combobox (`GET /v1/search/suggest`) distinguishing localities, colleges, and direct listing shortcuts.
- Filter controls show live backend facet counts (`roomType`, `genderPolicy`, `amenities`) alongside each option.

### Owner workspace & verification (/owner/*, /profile)
- Owner navigation includes **My listings** (`/owner/listings`), **Requests** (`/owner/requests`), and **Analytics** (`/owner/analytics`).
- Unverified owners see a high-contrast KYC banner and can submit masked Aadhaar, PAN, passport, driving licence, or voter ID documents plus selfie via signed upload URLs on `/profile` or directly from `/owner/listings`.
- Listing creation (`/owner/listings/new`) steps owners through room details, private address & Indore/Bhopal/Pune coordinate presets, amenities, house rules, and multi-photo signed uploads before submitting for review.
- Owner requests (`/owner/requests`) surfaces student verification signals (`phoneVerified`, `emailVerified`, completed stays) alongside approve/reject/check-in/complete/cancel booking actions and tour confirmation/decline/no-show flows.
- Owner analytics (`/owner/analytics`) summarizes totals, previous-window basis-point changes, conversion funnel percentages, response performance, and daily rollup trends with an accessible semantic table.

## Motion
Motion is restrained to keep the interface utilitarian:
- Orchestrated moment: exactly one sequenced animation occurs on home page load. The three hero handbills are pinned in sequence with a short drop-and-settle and slight rotation. This animation is implemented purely with CSS keyframes and is completely disabled under `prefers-reduced-motion`.
- Functional transitions: interactive components (dialog opening, sheet sliding, button active press, tab switching) use quick, functional transitions only.
- Strict prohibitions: no scroll-triggered reveal animations, no entrance fades on scroll, and no hover lift on every card.

## Avoid list
The interface strictly avoids generic SaaS and landing page clichés:
- No purple or blue linear or radial gradients.
- No frosted glass or glassmorphism effects.
- No emoji used as interface icons or badges.
- No identical three-card feature grids ("Why choose us").
- No fake testimonials or fabricated student reviews.
- No fake stats, listing counts, or inflated user numbers.
- No directional arrows ("→") appended to button copy.
- No middle-dot meta strings separating listing metadata (use spacing or commas).
- All icons come strictly from Remix Icon (`@remixicon/react`).

## Components and libraries
- shadcn/ui built on Base UI primitives: Dialog, Sheet, Input, Select, Checkbox, Textarea, and Sonner toasts.
- TanStack Query: client data fetching, caching, and server state management.
- Prohibited dependencies: GSAP, Three.js, Motion (Framer Motion), or other third-party motion libraries.

## Copywriting
Interface copy is direct, specific, and written in sentence case for students:
- Call to action buttons describe the exact resulting operation: "Send code", "Verify and continue", "Save room", "Apply to book".
- Error messages state what happened and what specific action to take next.
- Empty states give clear context and invite the immediate next step (for example: "No saved rooms yet. Browse rooms in Indore.").
- No marketing hyperbole and never invent facts about properties, colleges, or user stats.

## Accessibility
- Landmarks: semantic HTML tags (`<header>`, `<nav>`, `<main>`, `<footer>`, `<aside>`, `<section>`).
- Form controls: explicitly associated labels for all inputs, selects, and checkboxes.
- Focus states: visible ballpoint focus ring on all interactive elements.
- Keyboard navigation: fully operable filter sheets, dialogs, dropdowns, and pagination.
- Alternative text: informative image alt text derived directly from listing titles and room categories.
- Reduced motion: all CSS animations and transitions strictly respect `prefers-reduced-motion: reduce`.
- Colour contrast: all text-to-background combinations meet or exceed WCAG AA requirements (4.5:1 for normal text, 3:1 for large text).

## Component states
Every data-driven view provides three distinct states:
1. Loading state: skeleton placeholders preserving layout stability without layout shifts.
2. Empty state: clear, non-punitive messaging offering a relevant forward action.
3. Error state: human-readable explanation of the issue with an explicit "Try again" retry action.
