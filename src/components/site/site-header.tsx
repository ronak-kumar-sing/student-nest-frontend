"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiAddLine, RiMenuLine, RiUserLine } from "@remixicon/react";
import { useAuth } from "@/lib/auth/auth-provider";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Wordmark } from "./wordmark";

const rooms = { href: "/rooms", label: "Rooms" };
const roommates = { href: "/roommates", label: "Roommates" };
const guestLinks = [
  { href: "/", label: "Home" },
  rooms,
  roommates,
  { href: "/#how-it-works", label: "How it works" },
];
const studentLinks = [
  rooms,
  roommates,
  { href: "/saved", label: "Saved" },
  { href: "/bookings", label: "Bookings" },
  { href: "/messages", label: "Messages" },
];
const ownerLinks = [
  { href: "/owner/listings", label: "My listings" },
  { href: "/owner/requests", label: "Requests" },
  { href: "/owner/analytics", label: "Analytics" },
  { href: "/messages", label: "Messages" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { status, me, role, signOut } = useAuth();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [overSky, setOverSky] = useState(true);
  const signedIn = status === "signed-in";
  const links = !signedIn
    ? guestLinks
    : role === "owner"
      ? ownerLinks
      : role === "admin"
        ? [rooms]
        : studentLinks;

  useEffect(() => {
    if (pathname !== "/") return;
    const update = () => setOverSky(window.scrollY < 32);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  function navLinks(mobile = false) {
    return links.map(({ href, label }) => {
      const active = pathname === href || pathname.startsWith(href + "/");
      return (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          onClick={() => setSheetOpen(false)}
          className={cn(
            "rounded-full px-4 py-2.5 font-medium transition-colors",
            mobile ? "hover:bg-secondary" : "hover:bg-white/10",
            active && (mobile ? "bg-secondary" : "bg-white/15")
          )}
        >
          {label}
        </Link>
      );
    });
  }

  const listProperty = (
    <Link
      href="/owner/listings/new"
      onClick={() => setSheetOpen(false)}
      className="inline-flex items-center gap-1.5 font-medium hover:underline underline-offset-4"
    >
      <RiAddLine className="size-[18px]" aria-hidden="true" />
      List property
    </Link>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full text-white transition-colors duration-200 [&_:focus-visible]:outline-sun",
        pathname === "/" && "-mb-18 lg:-mb-22",
        pathname === "/" && overSky ? "bg-transparent" : "bg-midnight"
      )}
    >
      <div className="mx-auto flex h-18 max-w-[1540px] items-center justify-between gap-1 px-4 text-sm min-[360px]:gap-4 min-[360px]:px-5 sm:px-8 lg:grid lg:h-22 lg:grid-cols-[1fr_auto_1fr] lg:px-[5%]">
        <div className="flex">
          <Wordmark />
        </div>
        <nav
          aria-label="Main"
          className="hidden items-center gap-0.5 rounded-full border border-white/15 bg-white/[.065] p-1 backdrop-blur-lg lg:flex"
        >
          {navLinks()}
        </nav>
        <div className="flex items-center justify-end gap-1 min-[360px]:gap-3 lg:gap-5">
          {!signedIn && <div className="hidden lg:flex">{listProperty}</div>}
          {signedIn ? (
            <>
              <Link
                href="/profile"
                aria-label="Your profile"
                aria-current={pathname === "/profile" ? "page" : undefined}
                className="flex items-center gap-2"
              >
                <span className="grid size-9 place-items-center rounded-full bg-sun font-bold text-midnight">
                  {initials(me?.displayName)}
                </span>
                <span className="hidden lg:inline">Profile</span>
              </Link>
              <button
                type="button"
                className="hidden hover:underline lg:inline"
                onClick={() => signOut()}
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3 font-semibold whitespace-nowrap min-[360px]:px-4 text-midnight hover:bg-sun sm:h-11 sm:px-5"
            >
              <RiUserLine className="hidden size-4 sm:block" aria-hidden="true" />
              Log in
            </Link>
          )}

          <div className="flex lg:hidden">
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Open navigation menu"
                    className="hover:bg-white/15 hover:text-white"
                  />
                }
              >
                <RiMenuLine className="size-6" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="gap-6 overflow-y-auto bg-card p-6">
                <SheetTitle>Student Nest</SheetTitle>
                <nav aria-label="Mobile" className="flex flex-col gap-1">
                  {navLinks(true)}
                  <Link className="px-4 py-3 font-semibold text-ballpoint" href="/#download" onClick={() => setSheetOpen(false)}>Download Android app</Link>
                </nav>
                <div className="flex flex-col items-start gap-5 border-t px-4 pt-5">
                  {signedIn ? (
                    <>
                      <Link href="/profile" onClick={() => setSheetOpen(false)}>
                        Profile
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSheetOpen(false);
                          signOut();
                        }}
                      >
                        Log out
                      </button>
                    </>
                  ) : (
                    <>
                      {listProperty}
                      <Link href="/login" onClick={() => setSheetOpen(false)}>
                        Log in
                      </Link>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
