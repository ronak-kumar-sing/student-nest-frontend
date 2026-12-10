import React from "react";
import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/rooms", label: "Browse rooms" },
  { href: "/roommates", label: "Roommates" },
  { href: "/saved", label: "Saved" },
  { href: "/bookings", label: "Bookings" },
  { href: "/owner/listings", label: "Owner portal" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
  { href: "/login", label: "Log in" },
];

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-hairline bg-paper py-10 text-sm text-muted-ink">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-heading font-semibold text-ink">Student Nest</p>
          <p>Rooms are listed by their owners. Student Nest does not charge brokerage.</p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-caption text-muted-ink hover:text-ballpoint hover:underline transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
