import Link from "next/link";
import Image from "next/image";
import { RiArrowRightLine, RiArrowRightUpLine } from "@remixicon/react";
import type { CityOption } from "@/hooks/use-cities";

const areas: Record<string, string[]> = {
  indore: ["Vijay Nagar", "Bhawarkuan", "Palasia"],
  bhopal: ["MP Nagar", "Arera Colony", "Kolar Road"],
  pune: ["Kothrud", "Viman Nagar", "Hinjewadi"],
};

export function CityDirectory({ cities }: { cities: CityOption[] }) {
  return (
    <section id="cities" aria-labelledby="cities-heading" className="scroll-mt-28">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 id="cities-heading" className="text-2xl font-semibold tracking-tight sm:text-[34px]">
          Explore by city
        </h2>
        <Link
          href="/rooms"
          className="flex items-center gap-1.5 text-sm font-semibold hover:underline sm:gap-2"
        >
          <span className="sm:hidden">All rooms</span>
          <span className="hidden sm:inline">Browse all rooms</span>
          <RiArrowRightLine aria-hidden="true" className="size-5" />
        </Link>
      </div>
      <div className="grid gap-7 md:grid-cols-3 md:gap-5 lg:gap-6">
        {cities.map(({ slug, name, listingCount }) => {
          const url = `/rooms?city=${encodeURIComponent(slug)}`;
          return (
            <div key={slug}>
              <Link
                href={url}
                aria-label={`Explore rooms in ${name}`}
                className="group relative isolate flex aspect-[1.85] items-end justify-between overflow-hidden rounded-[20px] bg-midnight p-5 text-white md:aspect-[1.45] lg:aspect-[1.74] lg:p-6"
              >
                <Image
                  src={areas[slug] ? `/campus/${slug}.webp` : "/campus/hero.webp"}
                  alt=""
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1360px) 33vw, 395px"
                  className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#08132b]/95 via-[#08132b]/25 to-transparent" />
                <div>
                  <h3 className="text-[28px] leading-tight font-semibold tracking-tight lg:text-[32px]">
                    {name}
                  </h3>
                  {listingCount !== undefined && (
                    <p className="mt-1 text-sm font-medium">
                      {listingCount} open {listingCount === 1 ? "listing" : "listings"}
                    </p>
                  )}
                </div>
                <span className="grid size-10 place-items-center rounded-full border border-white/45 bg-white/15 backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-midnight">
                  <RiArrowRightUpLine aria-hidden="true" className="size-5" />
                </span>
              </Link>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-ink">
                {areas[slug]?.map((area) => (
                  <Link
                    key={area}
                    href={`${url}&q=${encodeURIComponent(area)}`}
                    className="py-1 underline decoration-hairline underline-offset-4 hover:text-ink hover:decoration-current"
                  >
                    {area}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
