"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  type RemixiconComponentType,
  RiArrowDownSLine,
  RiArrowRightLine,
  RiArrowUpSLine,
  RiBuilding2Line,
  RiCalendarScheduleLine,
  RiCheckLine,
  RiGroupLine,
  RiLockLine,
  RiMapPinLine,
  RiSearchLine,
  RiShieldCheckLine,
  RiSmartphoneLine,
  RiStarFill,
} from "@remixicon/react";
import type { CityOption } from "@/hooks/use-cities";
import { Handbill } from "@/components/handbill/handbill";
import { StatusChip } from "@/components/handbill/status-chip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GuideRole = "student" | "owner";

interface WorkflowStep {
  step: number;
  title: string;
  detail: string;
  href: string;
  cta: string;
  markerClass: string;
}

const CITY_CORRIDORS: Record<
  string,
  {
    campuses: string;
    areas: string[];
    highlightTone: string;
  }
> = {
  indore: {
    campuses: "Near IIPS, DAVV, SGSITS, Medicaps, and Prestige",
    areas: ["Vijay Nagar", "Bhawarkuan", "Palasia"],
    highlightTone: "border-t-2 border-t-[var(--marigold-border)]",
  },
  bhopal: {
    campuses: "Near MANIT and LNCT campus corridors",
    areas: ["MP Nagar", "Arera Colony", "Kolar Road"],
    highlightTone: "border-t-2 border-t-[var(--pink-slip-border)]",
  },
  pune: {
    campuses: "Near COEP, Symbiosis, and western IT belts",
    areas: ["Kothrud", "Viman Nagar", "Hinjewadi"],
    highlightTone: "border-t-2 border-t-[var(--mint-slip-border)]",
  },
};

const STUDENT_STEPS: WorkflowStep[] = [
  {
    step: 1,
    title: "Search by college, locality, and monthly budget",
    detail:
      "Pick Indore, Bhopal, or Pune, use locality autocomplete near your campus, and filter by 1 RK, 1 BHK, PG, hostel, shared room, gender policy, per-bed or whole-unit rent, and 17 amenities.",
    href: "/rooms",
    cta: "Browse rooms",
    markerClass:
      "border-[var(--marigold-border)] bg-marigold text-[var(--marigold-ink)]",
  },
  {
    step: 2,
    title: "Compare full costs with zero hidden fees",
    detail:
      "Every room shows monthly rent, security deposit, maintenance, lock-in and notice periods, food inclusion, and utility bills upfront—alongside verified-stay ratings and owner KYC status.",
    href: "/rooms?city=indore",
    cta: "Inspect sample listings",
    markerClass:
      "border-[var(--pink-slip-border)] bg-pink-slip text-[var(--pink-slip-ink)]",
  },
  {
    step: 3,
    title: "Shortlist rooms, request a visit, or match roommates",
    detail:
      "Save shortlisted rooms, book an in-person or video tour, message the owner directly, or fill out the roommate profile wizard to compare compatibility scores before moving in.",
    href: "/roommates",
    cta: "Explore roommate finder",
    markerClass:
      "border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)]",
  },
  {
    step: 4,
    title: "Apply directly and unlock the exact address",
    detail:
      "Submit your move-in date and stay duration in your bookings tracker. Public pins stay privacy-fuzzed (~300m circle) until the owner confirms your tour or approves your booking.",
    href: "/bookings",
    cta: "View bookings tracker",
    markerClass: "border-ballpoint bg-ballpoint text-ballpoint-foreground",
  },
];

const OWNER_STEPS: WorkflowStep[] = [
  {
    step: 1,
    title: "Verify your owner profile once",
    detail:
      "Switch to Owner mode from your profile and submit KYC verification documents. Approved owners display a verified badge on every room card and detail page.",
    href: "/profile",
    cta: "Go to profile & KYC",
    markerClass:
      "border-[var(--mint-slip-border)] bg-mint-slip text-[var(--mint-slip-ink)]",
  },
  {
    step: 2,
    title: "Publish rooms with real bed and unit inventory",
    detail:
      "Add rent, deposit, maintenance, bills covered, floor capacity, house rules, nearby landmarks, and photos in one structured form—with whole-unit or per-bed tracking.",
    href: "/owner/listings/new",
    cta: "List a property",
    markerClass:
      "border-[var(--marigold-border)] bg-marigold text-[var(--marigold-ink)]",
  },
  {
    step: 3,
    title: "Manage tours, messages, and bookings in one queue",
    detail:
      "Review incoming student inquiries, approve or reschedule tour times, and accept or decline booking requests. Seat availability updates automatically when a student checks in.",
    href: "/owner/requests",
    cta: "Open owner inbox",
    markerClass:
      "border-[var(--pink-slip-border)] bg-pink-slip text-[var(--pink-slip-ink)]",
  },
  {
    step: 4,
    title: "Track occupancy and monthly payouts",
    detail:
      "See live published properties, available vs. occupied beds, response times, and booking conversion stats in the owner analytics dashboard.",
    href: "/owner/analytics",
    cta: "Open analytics",
    markerClass: "border-ballpoint bg-ballpoint text-ballpoint-foreground",
  },
];

interface PlatformFeature {
  title: string;
  description: string;
  detail: string;
  href: string;
  linkLabel: string;
  icon: RemixiconComponentType;
}

const PLATFORM_FEATURES: PlatformFeature[] = [
  {
    title: "Campus search and instant locality hints",
    description:
      "Search directly by city, college gate, or neighborhood without endless scrolling.",
    detail:
      "Filter across 1 RK, 1–3 BHK flats, PGs, hostels, and shared rooms with URL-synced filters you can bookmark or share with friends.",
    href: "/rooms",
    linkLabel: "Open room search",
    icon: RiSearchLine,
  },
  {
    title: "Privacy-first location unlocking",
    description:
      "Street numbers and exact pin coordinates stay hidden on public browse pages.",
    detail:
      "Listings show a neighborhood walking circle first to protect current student tenants, then reveal the exact street address once your tour or booking is approved.",
    href: "/rooms?city=indore",
    linkLabel: "See how listings appear",
    icon: RiLockLine,
  },
  {
    title: "Compatibility-scored roommate finder",
    description:
      "Find flatmates who match your study hours, sleep routine, food habits, and budget.",
    detail:
      "Set preferences once in the Roommates wizard, inspect plain-English compatibility breakdowns, and approve requests before sharing contact details.",
    href: "/roommates",
    linkLabel: "Build roommate profile",
    icon: RiGroupLine,
  },
  {
    title: "Tours, owner chat, and direct bookings",
    description:
      "Coordinate visits and confirm your stay directly with the owner—no broker calls.",
    detail:
      "Shortlist rooms in Saved, request in-person or video walkthroughs, and track live status updates from requested to checked in.",
    href: "/bookings",
    linkLabel: "Check booking flow",
    icon: RiCalendarScheduleLine,
  },
  {
    title: "Owner KYC verification and seat management",
    description:
      "Dedicated tools for landlords, hostel wardens, and PG operators.",
    detail:
      "Publish multiple units, manage per-bed seat counts, verify owner KYC for higher student trust, and inspect occupancy analytics.",
    href: "/owner/listings",
    linkLabel: "View owner tools",
    icon: RiBuilding2Line,
  },
  {
    title: "Verified-stay reviews and moderation reports",
    description:
      "Ratings come from real stays, backed by safety flagging for inaccurate posts.",
    detail:
      "Students rate cleanliness, safety, owner responsiveness, and value; helpful votes surface balanced feedback and moderation keeps brokers out.",
    href: "/rooms?sort=rating",
    linkLabel: "Browse top-rated rooms",
    icon: RiStarFill,
  },
];

const COMPARISON_ROWS: Array<{
  topic: string;
  broker: string;
  studentNest: string;
}> = [
  {
    topic: "Brokerage fee",
    broker: "15 to 30 days of rent charged on every move-in.",
    studentNest: "₹0 brokerage. Deals happen directly between student and owner.",
  },
  {
    topic: "Cost clarity",
    broker: "Deposit, maintenance, food rules, and bills revealed late.",
    studentNest: "Rent, deposit, notice period, lock-in, and bills listed upfront.",
  },
  {
    topic: "Exact address privacy",
    broker: "Shared in unverified WhatsApp forwards and group chats.",
    studentNest: "Public map pin stays fuzzed until your tour or booking is approved.",
  },
  {
    topic: "Owner verification",
    broker: "No standardized identity or ownership check visible.",
    studentNest: "KYC review issues a Verified owner trust badge across listings.",
  },
  {
    topic: "Roommate matching",
    broker: "Random vacancy pairing with clashing schedules.",
    studentNest: "Scored lifestyle compatibility with opt-in contact sharing.",
  },
];

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-brokerage",
    question: "Does Student Nest charge brokerage or a booking commission?",
    answer:
      "No. Student Nest connects students directly with property owners and charges ₹0 brokerage on room discovery, tour requests, roommate matches, or booking applications.",
  },
  {
    id: "faq-privacy",
    question: "Why is the exact street address hidden when browsing rooms?",
    answer:
      "To protect student residents and owners from unsolicited drop-ins, public search results only show the locality and a privacy-fuzzed map circle. Your exact street address and pin coordinates unlock automatically once an owner confirms your tour or approves your booking.",
  },
  {
    id: "faq-kyc",
    question: "How are property owners verified before earning a Verified badge?",
    answer:
      "Owners submit identity and property KYC documents from their Profile page. Once reviewed and approved, all of their published rooms carry a green Verified owner indicator.",
  },
  {
    id: "faq-roommates",
    question: "How does Roommate Finder work without exposing my phone number?",
    answer:
      "You create a habit and budget profile (sleep schedule, study habits, cleanliness, diet, smoking policy, preferred localities). Matched students only see your compatibility score and match reasons—your direct contact is shared only when both sides accept a request.",
  },
  {
    id: "faq-tour-vs-booking",
    question: "Should I request a tour first or apply to book right away?",
    answer:
      "Either path works. Request a tour from any listing page when you want an in-person or video walkthrough first, or submit a formal booking application with your move-in date and duration if you already know the property.",
  },
  {
    id: "faq-demo-login",
    question: "How do I sign in or try Student Nest right now?",
    answer:
      "Use passwordless 6-digit email verification on the Log in page—there are no passwords to manage. When Demo Mode is enabled on the backend, you can also sign in with one click as either a Demo Student or a Demo Owner.",
  },
];

export function LandingExplainer({ cities }: { cities: CityOption[] }) {
  const [activeRole, setActiveRole] = useState<GuideRole>("student");
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const steps = activeRole === "student" ? STUDENT_STEPS : OWNER_STEPS;

  return (
    <div className="space-y-20 mt-20">
      {/* 1. Cities & Campus Gateways */}
      <section
        id="cities"
        aria-labelledby="cities-heading"
        className="pt-12 border-t border-hairline scroll-mt-20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <h2
              id="cities-heading"
              className="font-heading text-title font-semibold text-ink"
            >
              Where Student Nest operates
            </h2>
            <p className="text-body text-muted-ink max-w-prose">
              Direct-from-owner PGs, 1 RKs, flats, and hostels organized around major college neighborhoods. Pick a city to browse open listings or jump straight to a campus corridor.
            </p>
          </div>
          <Link
            href="/rooms"
            className="inline-flex items-center gap-1.5 text-caption font-semibold text-ballpoint hover:underline shrink-0"
          >
            Browse all rooms
            <RiArrowRightLine className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {cities.map((c) => {
            const corridor = CITY_CORRIDORS[c.slug] ?? {
              campuses: "Student neighborhoods and college corridors",
              areas: [],
              highlightTone: "border-t-2 border-t-ballpoint",
            };
            const countLabel =
              typeof c.listingCount === "number"
                ? `${c.listingCount} open ${c.listingCount === 1 ? "listing" : "listings"}`
                : "Active campus zone";

            return (
              <div
                key={c.slug}
                className={cn(
                  "rounded-sm border border-hairline bg-card p-5 flex flex-col justify-between gap-5",
                  corridor.highlightTone
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-lead font-bold text-ink">
                        {c.name}
                      </h3>
                      {c.state && (
                        <p className="text-caption text-muted-ink">{c.state}</p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-sm border border-hairline bg-paper px-2.5 py-0.5 text-caption font-medium text-ink">
                      <RiMapPinLine
                        className="size-3.5 text-ballpoint"
                        aria-hidden="true"
                      />
                      {countLabel}
                    </span>
                  </div>

                  <p className="text-caption text-muted-ink">
                    {corridor.campuses}
                  </p>

                  {corridor.areas.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {corridor.areas.map((area) => (
                        <Link
                          key={area}
                          href={`/rooms?city=${encodeURIComponent(c.slug)}&q=${encodeURIComponent(area)}`}
                          className="rounded-sm border border-control-border bg-paper px-2.5 py-1 text-caption text-ink hover:border-ballpoint hover:text-ballpoint transition-colors"
                        >
                          {area}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href={`/rooms?city=${encodeURIComponent(c.slug)}`}
                  className="inline-flex items-center justify-between pt-3 border-t border-hairline text-caption font-semibold text-ballpoint hover:underline"
                >
                  <span>Explore rooms in {c.name}</span>
                  <RiArrowRightLine className="size-4" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Role-Switchable Workflow Guide + Live Slip Demo */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="pt-12 border-t border-hairline scroll-mt-20"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <h2
              id="how-it-works-heading"
              className="font-heading text-title font-semibold text-ink"
            >
              How Student Nest works end to end
            </h2>
            <p className="text-body text-muted-ink max-w-prose">
              Built for both sides of campus housing. Switch roles below to see the exact journey from first search or KYC check to move-in.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose guide perspective"
            className="inline-flex rounded-sm border border-control-border bg-card p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeRole === "student"}
              onClick={() => setActiveRole("student")}
              className={cn(
                "px-3.5 py-1.5 text-caption font-semibold rounded-sm transition-colors",
                activeRole === "student"
                  ? "bg-ballpoint text-ballpoint-foreground"
                  : "text-muted-ink hover:text-ink"
              )}
            >
              Looking for a room
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeRole === "owner"}
              onClick={() => setActiveRole("owner")}
              className={cn(
                "px-3.5 py-1.5 text-caption font-semibold rounded-sm transition-colors",
                activeRole === "owner"
                  ? "bg-ballpoint text-ballpoint-foreground"
                  : "text-muted-ink hover:text-ink"
              )}
            >
              Listing a property
            </button>
          </div>
        </div>

        <div
          role="tabpanel"
          aria-label={
            activeRole === "student" ? "Student workflow" : "Property owner workflow"
          }
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left: Ordered 4-step workflow */}
          <ol className="lg:col-span-7 flex flex-col gap-4">
            {steps.map((item) => (
              <li
                key={item.step}
                className="flex items-start gap-4 rounded-sm border border-hairline bg-card p-5"
              >
                <span
                  className={cn(
                    "inline-flex size-7 shrink-0 items-center justify-center rounded-sm border text-caption font-bold mt-0.5",
                    item.markerClass
                  )}
                  aria-hidden="true"
                >
                  {item.step}
                </span>
                <div className="space-y-2 flex-1">
                  <h3 className="font-heading text-lead font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="text-caption text-muted-ink max-w-prose">
                    {item.detail}
                  </p>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-caption font-semibold text-ballpoint hover:underline pt-0.5"
                  >
                    {item.cta}
                    <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>

          {/* Right: Concrete Status & Privacy Slip Walkthrough */}
          <div className="lg:col-span-5 space-y-5">
            {activeRole === "student" ? (
              <Handbill tone="mint" tilt={0} pinned={true} className="space-y-4">
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-inherit">
                    <RiShieldCheckLine className="size-4" aria-hidden="true" />
                    Location privacy and booking states
                  </span>
                  <StatusChip status="approved" />
                </div>

                <h3 className="font-heading text-lead font-bold text-inherit">
                  What unlocks after the owner approves
                </h3>

                <p className="text-caption text-inherit max-w-prose">
                  While browsing publicly, map coordinates stay fuzzed within a walking radius so buildings are not harassed by brokers. As soon as your booking is approved or your tour is confirmed, the full street address and map coordinates unlock on your room detail and booking pages.
                </p>

                <div className="pt-2 border-t border-current/25 space-y-2">
                  <p className="text-caption font-semibold text-inherit">
                    Booking lifecycle statuses you can track live:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <StatusChip status="requested" label="Tour requested" />
                    <StatusChip status="confirmed" label="Tour confirmed" />
                    <StatusChip status="pending" label="Application pending" />
                    <StatusChip status="approved" />
                    <StatusChip status="checked_in" />
                  </div>
                </div>
              </Handbill>
            ) : (
              <Handbill tone="marigold" tilt={0} pinned={true} className="space-y-4">
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-inherit">
                    <RiBuilding2Line className="size-4" aria-hidden="true" />
                    Owner workspace safeguards
                  </span>
                  <StatusChip status="published" />
                </div>

                <h3 className="font-heading text-lead font-bold text-inherit">
                  Full control over seats, visits, and privacy
                </h3>

                <p className="text-caption text-inherit max-w-prose">
                  Your exact house number is withheld from anonymous web traffic and revealed only to students you approve for a tour or stay. Per-bed PGs and hostels decrement available bed capacity cleanly when you approve a check-in.
                </p>

                <div className="pt-2 border-t border-current/25 space-y-2">
                  <p className="text-caption font-semibold text-inherit">
                    Listing and review statuses in your portal:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <StatusChip status="draft" />
                    <StatusChip status="pending_review" />
                    <StatusChip status="published" />
                    <StatusChip status="paused" />
                  </div>
                </div>
              </Handbill>
            )}

            <div className="rounded-sm border border-hairline bg-card p-5 space-y-2">
              <div className="flex items-center gap-2 text-caption font-semibold text-ink">
                <RiSmartphoneLine className="size-4 text-ballpoint" aria-hidden="true" />
                Web and Android stay in sync
              </div>
              <p className="text-caption text-muted-ink">
                Start shortlisting rooms on <span className="font-medium text-ink">student-nest.live</span> and continue tours, inquiries, and bookings from the Student Nest Android preview app against the same account and Firestore state.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Complete Feature Ledger */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="pt-12 border-t border-hairline scroll-mt-20"
      >
        <div className="space-y-2 max-w-2xl">
          <h2
            id="features-heading"
            className="font-heading text-title font-semibold text-ink"
          >
            Everything built into Student Nest
          </h2>
          <p className="text-body text-muted-ink max-w-prose">
            Every core workflow—discovery, roommate matching, tour scheduling, booking applications, KYC verification, and owner analytics—lives inside one connected product.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2 border-t border-hairline pt-8">
          {PLATFORM_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.title}
                className="flex items-start gap-4 pb-6 border-b border-hairline"
              >
                <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm border border-hairline bg-card text-ballpoint mt-0.5">
                  <Icon className="size-5" aria-hidden={true} />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-heading text-lead font-semibold text-ink">
                    {feat.title}
                  </h3>
                  <p className="text-caption font-medium text-ink max-w-prose">
                    {feat.description}
                  </p>
                  <p className="text-caption text-muted-ink max-w-prose">
                    {feat.detail}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={feat.href}
                      className="inline-flex items-center gap-1 text-caption font-semibold text-ballpoint hover:underline"
                    >
                      {feat.linkLabel}
                      <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Broker Comparison & Guarantees */}
      <section
        id="trust"
        aria-labelledby="trust-heading"
        className="pt-12 border-t border-hairline scroll-mt-20"
      >
        <div className="space-y-2 max-w-2xl">
          <h2
            id="trust-heading"
            className="font-heading text-title font-semibold text-ink"
          >
            Direct owner listings vs. middleman brokers
          </h2>
          <p className="text-body text-muted-ink max-w-prose">
            Why students and owners switch from informal handoffs and paid brokerage to direct, documented agreements.
          </p>
        </div>

        {/* Mobile stacked comparison (avoids horizontal scrolling on 360px-640px screens) */}
        <div className="mt-8 space-y-3 md:hidden">
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.topic}
              className="rounded-sm border border-hairline bg-card p-4 space-y-2.5"
            >
              <h3 className="font-heading text-body font-semibold text-ink">
                {row.topic}
              </h3>
              <div className="space-y-1 text-caption">
                <p className="text-muted-ink">
                  <span className="font-semibold text-ink">Traditional broker: </span>
                  {row.broker}
                </p>
                <p className="text-ink flex items-start gap-1.5">
                  <RiCheckLine
                    className="size-4 text-jade-accent shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="font-semibold text-jade-accent">Student Nest: </span>
                    {row.studentNest}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop comparison table */}
        <div className="mt-8 hidden md:block overflow-x-auto rounded-sm border border-hairline bg-card">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-paper">
                <th scope="col" className="px-4 py-3 text-caption font-semibold text-ink">
                  What matters
                </th>
                <th scope="col" className="px-4 py-3 text-caption font-semibold text-muted-ink">
                  Traditional broker
                </th>
                <th scope="col" className="px-4 py-3 text-caption font-semibold text-jade-accent">
                  Student Nest direct
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.topic} className="align-top">
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-caption font-semibold text-ink whitespace-nowrap"
                  >
                    {row.topic}
                  </th>
                  <td className="px-4 py-3.5 text-caption text-muted-ink">
                    {row.broker}
                  </td>
                  <td className="px-4 py-3.5 text-caption text-ink">
                    <span className="inline-flex items-start gap-2">
                      <RiCheckLine
                        className="size-4 text-jade-accent shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{row.studentNest}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Frequently Asked Questions */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="pt-12 border-t border-hairline scroll-mt-20"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4 space-y-2">
            <h2
              id="faq-heading"
              className="font-heading text-title font-semibold text-ink"
            >
              Common questions
            </h2>
            <p className="text-body text-muted-ink max-w-prose">
              Quick answers about pricing, address privacy, owner verification, tours, and signing in.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-hairline rounded-sm border border-hairline bg-card">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              const panelId = `${item.id}-panel`;

              return (
                <div key={item.id}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenFaqId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-body font-semibold text-ink hover:bg-paper/60 transition-colors"
                    >
                      <span>{item.question}</span>
                      {isOpen ? (
                        <RiArrowUpSLine
                          className="size-5 shrink-0 text-muted-ink"
                          aria-hidden="true"
                        />
                      ) : (
                        <RiArrowDownSLine
                          className="size-5 shrink-0 text-muted-ink"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="px-5 pb-5 text-caption text-muted-ink max-w-prose"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Final Action Strip */}
      <section
        aria-labelledby="get-started-heading"
        className="rounded-sm border border-hairline bg-card p-6 sm:p-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="space-y-2 max-w-xl">
          <h2
            id="get-started-heading"
            className="font-heading text-title font-semibold text-ink"
          >
            Ready to find a room or list your place?
          </h2>
          <p className="text-body text-muted-ink max-w-prose">
            Start browsing open rooms in Indore, Bhopal, or Pune, match with roommates, or publish a verified listing directly without brokers.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <Button
            render={<Link href="/rooms" />}
            nativeButton={false}
            className="bg-ballpoint text-ballpoint-foreground font-semibold px-4"
          >
            Browse rooms
          </Button>
          <Button
            render={<Link href="/roommates" />}
            nativeButton={false}
            variant="outline"
            className="border-control-border text-ink font-semibold px-4"
          >
            Find roommates
          </Button>
          <Button
            render={<Link href="/owner/listings/new" />}
            nativeButton={false}
            variant="outline"
            className="border-control-border text-ink font-semibold px-4"
          >
            List a property
          </Button>
        </div>
      </section>
    </div>
  );
}
