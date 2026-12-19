import Link from "next/link";
import { Wordmark } from "./wordmark";

const links = [
  { href: "/rooms", label: "Browse rooms" },
  { href: "/roommates", label: "Roommates" },
  { href: "/saved", label: "Saved" },
  { href: "/bookings", label: "Bookings" },
  { href: "/owner/listings", label: "Owner portal" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
  { href: "/login", label: "Log in" },
  { href: "/#download", label: "Get Android app" },
];

export function SiteFooter() {
  return (
    <footer className="bg-midnight text-sm text-white [&_:focus-visible]:outline-sun">
      <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-9 px-5 py-12 sm:px-8 md:flex-row md:items-center lg:px-16">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs leading-relaxed text-white/75">
            Rooms are listed by their owners. Student Nest does not charge brokerage.
          </p>
        </div>
        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 sm:gap-x-8"
        >
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="py-1 font-medium hover:text-sun">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
