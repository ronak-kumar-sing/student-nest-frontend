"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { RiAddLine, RiArrowRightLine, RiShieldCheckLine } from "@remixicon/react";
import { DemoSignIn } from "@/components/auth/demo-sign-in";
import { useAuth } from "@/lib/auth/auth-provider";
import { cn } from "@/lib/utils";

const guides = [
  {
    label: "Looking for a room",
    title: "What unlocks after the owner approves",
    note: "Once the owner confirms your visit or approves your booking, you can see the exact address and map pin.",
    steps: [
      {
        title: "Start with your commute",
        detail:
          "Search near your college. Filter by rent, room type, meals and amenities, then compare deposits and reviews from past residents.",
        href: "/rooms",
        action: "Browse rooms",
      },
      {
        title: "Shortlist a few places",
        detail:
          "Save your favourites, ask owners about house rules and request a video tour or an in-person visit.",
        href: "/saved",
        action: "See saved rooms",
      },
      {
        title: "Apply directly to the owner",
        detail:
          "Choose your move-in date and length of stay. Track the owner’s response and your check-in from Bookings.",
        href: "/bookings",
        action: "Check bookings",
      },
    ],
  },
  {
    label: "Listing a property",
    title: "Full control over seats, visits, and privacy",
    note: "Only students you approve for a tour or stay see the full address. Available beds update when a student checks in.",
    steps: [
      {
        title: "Verify your property",
        detail:
          "Set up your owner profile and submit your identity and property documents for review.",
        href: "/profile",
        action: "Open profile",
      },
      {
        title: "Show students what’s included",
        detail:
          "Add photos, available beds, rent, bills and house rules. Specify whether you charge per bed or for the whole space.",
        href: "/owner/listings/new",
        action: "List a property",
      },
      {
        title: "Manage visits and move-ins",
        detail:
          "Reply to messages, confirm tours and review applications. Check occupancy and enquiries in Analytics.",
        href: "/owner/requests",
        action: "Open owner inbox",
      },
    ],
  },
];

const questions = [
  {
    id: "brokerage",
    question: "Does Student Nest charge brokerage?",
    answer:
      "No. You deal directly with the owner. Student Nest charges no brokerage for searches, visits, roommate matches or booking applications. Check each listing for rent, deposits and other charges.",
  },
  {
    id: "privacy",
    question: "Why is the exact street address hidden?",
    answer:
      "The map shows an approximate area to protect residents’ privacy. The owner shares the exact address when they confirm your visit or approve your booking.",
  },
  {
    id: "verification",
    question: "What does a verified owner badge mean?",
    answer:
      "The owner’s identity and property documents have passed review. You can also read reviews from students who stayed there and report incorrect listing details.",
  },
  {
    id: "roommates",
    question: "Who can see my contact details?",
    answer:
      "Students can see your roommate preferences, bio, first name and last initial. You both need to accept a roommate request before you can see each other’s phone number and email.",
  },
  {
    id: "tour",
    question: "Can I visit before I apply?",
    answer:
      "Yes. Request an in-person or video tour from the room page. If you already know the property, you can apply straight away.",
  },
  {
    id: "login",
    question: "How do I sign in?",
    answer:
      "Enter your email on the login page and use the six-digit code we send you. If you’re new, you’ll choose a student or owner account when you sign up.",
  },
];

export function LandingExplainer() {
  const { status } = useAuth();
  const [roleIndex, setRoleIndex] = useState(0);
  const [openQuestion, setOpenQuestion] = useState<string | null>(questions[0].id);
  const guide = guides[roleIndex];

  return (
    <>
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="scroll-mt-28 border-t border-hairline pt-12"
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <h2 id="how-heading" className="text-2xl font-semibold sm:text-[34px]">
            How it works
          </h2>
          <div
            role="tablist"
            aria-label="Choose guide perspective"
            className="inline-flex rounded-full bg-secondary p-1"
          >
            {guides.map(({ label }, index) => (
              <button
                key={label}
                id={`guide-${index}`}
                aria-selected={index === roleIndex}
                aria-controls="guide"
                role="tab"
                tabIndex={index === roleIndex ? 0 : -1}
                onClick={() => setRoleIndex(index)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    const next = 1 - index;
                    setRoleIndex(next);
                    document.getElementById(`guide-${next}`)?.focus();
                  }
                }}
                className="min-h-11 rounded-full px-3 text-[13px] font-semibold text-muted-ink aria-selected:bg-card aria-selected:text-ink aria-selected:shadow-sm sm:px-6 sm:text-sm"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div id="guide" role="tabpanel" aria-labelledby={`guide-${roleIndex}`} className="mt-9">
          <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
            {guide.steps.map(({ title, detail, href, action }, index) => (
              <li key={title} className="flex flex-col items-start">
                <span
                  aria-hidden="true"
                  className="mb-4 grid size-9 place-items-center rounded-full bg-sun font-bold text-midnight"
                >
                  {index + 1}
                </span>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="mt-2 mb-4 max-w-prose leading-relaxed text-muted-ink">{detail}</p>
                <Link
                  href={href}
                  className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-ballpoint hover:underline"
                >
                  {action} <RiArrowRightLine aria-hidden="true" className="size-4" />
                </Link>
              </li>
            ))}
          </ol>
          <div
            id="trust"
            className="mt-9 flex scroll-mt-28 gap-4 rounded-2xl bg-secondary p-5 sm:p-6"
          >
            <RiShieldCheckLine aria-hidden="true" className="size-6 shrink-0" />
            <div>
              <h3 className="font-semibold">{guide.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-ink">{guide.note}</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="grid scroll-mt-28 gap-6 border-t border-hairline pt-10 lg:grid-cols-[1fr_2fr]"
      >
        <div>
          <h2 id="faq-heading" className="text-2xl font-semibold sm:text-[34px]">
            Common questions
          </h2>
          {status !== "signed-in" && (
            <Suspense fallback={null}>
              <DemoSignIn variant="hero" />
            </Suspense>
          )}
        </div>
        <div className="divide-y divide-hairline">
          {questions.map(({ id, question, answer }) => {
            const expanded = id === openQuestion;
            return (
              <div key={id}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`faq-${id}`}
                    onClick={() => setOpenQuestion(expanded ? null : id)}
                    className="flex w-full items-center justify-between gap-5 py-5 text-left text-base font-semibold hover:text-ballpoint sm:text-lg"
                  >
                    {question}
                    <RiAddLine
                      aria-hidden="true"
                      className={cn(
                        "size-5 shrink-0 transition-transform",
                        expanded && "rotate-45"
                      )}
                    />
                  </button>
                </h3>
                <p
                  hidden={!expanded}
                  id={`faq-${id}`}
                  className="max-w-prose pb-6 leading-relaxed text-muted-ink"
                >
                  {answer}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
