"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  RiBuildingLine,
  RiBarChartBoxLine,
  RiCalendarCheckLine,
  RiChat3Line,
  RiDownloadLine,
  RiGroupLine,
  RiHeartLine,
  RiHome5Line,
  RiMap2Line,
  RiSearchLine,
} from "@remixicon/react";
import { LazyMotion, domAnimation, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useAuth } from "@/lib/auth/auth-provider";

const rooms = { label: "Rooms", href: "/rooms", icon: RiSearchLine };
const inbox = { label: "Messages", href: "/messages", icon: RiChat3Line };
const owners = [
  { label: "Listings", href: "/owner/listings", icon: RiBuildingLine },
  { label: "Requests", href: "/owner/requests", icon: RiCalendarCheckLine },
  inbox,
  { label: "Stats", href: "/owner/analytics", icon: RiBarChartBoxLine },
];

export function MobileNav() {
  const pathname = usePathname();
  const search = useSearchParams();
  const { role } = useAuth();
  const reduce = useReducedMotion();
  const onRooms = pathname === "/rooms";
  if (
    ![
      "/",
      "/rooms",
      "/roommates",
      "/bookings",
      "/saved",
      ...owners.map((item) => item.href).filter((path) => path !== "/messages"),
    ].includes(pathname)
  )
    return null;
  const params = new URLSearchParams(onRooms ? search.toString() : "");
  params.delete("view");
  const list = { ...rooms, href: params.size ? "/rooms?" + params : "/rooms" };
  params.set("view", "map");
  const map = { label: "Map", href: "/rooms?" + params, icon: RiMap2Line };
  const active = onRooms ? (search.get("view") === "map" ? map.href : list.href) : pathname;
  const links =
    role === "owner"
      ? owners
      : role === "student"
        ? [
            list,
            map,
            { label: "Saved", href: "/saved", icon: RiHeartLine },
            inbox,
            { label: "Bookings", href: "/bookings", icon: RiCalendarCheckLine },
          ]
        : [
            { label: "Home", href: "/", icon: RiHome5Line },
            list,
            map,
            { label: "Mates", href: "/roommates", icon: RiGroupLine },
            { label: "Get app", href: "/#download", icon: RiDownloadLine },
          ];

  return (
    <LazyMotion features={domAnimation}>
      <nav
        aria-label="Quick links"
        className="mobile-tabs fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-card px-1 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] shadow-[0_-3px_14px_rgb(16_27_53_/_0.06)] md:hidden"
      >
        {links.map(({ label, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            aria-current={active === href ? "page" : undefined}
            onClick={(event) => {
              if (onRooms && href.startsWith("/rooms") && !event.metaKey && !event.ctrlKey) {
                event.preventDefault();
                window.history.replaceState(null, "", href);
                window.scrollTo({ top: 0, behavior: "instant" });
              }
            }}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-ink aria-[current=page]:font-bold aria-[current=page]:text-ink"
          >
            <span className="relative grid h-7 w-11 place-items-center">
              {active === href && (
                <m.span
                  layoutId={reduce ? undefined : "mobile-tab"}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 rounded-full bg-sun"
                />
              )}
              <Icon
                aria-hidden
                className={active === href ? "relative size-5 text-midnight" : "relative size-5"}
              />
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </LazyMotion>
  );
}
