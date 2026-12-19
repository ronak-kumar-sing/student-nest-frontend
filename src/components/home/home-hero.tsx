"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  RiArrowDownSLine,
  RiArrowRightLine,
  RiGraduationCapLine,
  RiMapPinLine,
  RiSearchLine,
  RiWallet3Line,
} from "@remixicon/react";
import { searchRooms, type CityDto, type SearchRoomsResponse } from "@/lib/api";
import { formatRupees, formatGenderPolicy } from "@/lib/api/format";
import { cityName, DEFAULT_CITY, filtersToSearchParams } from "@/lib/search-params";
import { useCities } from "@/hooks/use-cities";
import { AppDownload } from "@/components/site/app-download";
import { RoomPhoto } from "@/components/rooms/room-photo";
import { SearchSuggestInput } from "@/components/rooms/search-suggest-input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { CityDirectory } from "./city-directory";
import { RoommateBanner } from "./roommate-banner";
import { LandingExplainer } from "./landing-explainer";

export interface HomeHeroProps {
  initialCities?: CityDto[];
  initialFeaturedRooms?: SearchRoomsResponse;
}

export function HomeHero({ initialCities, initialFeaturedRooms }: HomeHeroProps = {}) {
  const router = useRouter();
  const [city, setCity] = useState<string>(DEFAULT_CITY);
  const [q, setQ] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const { cities } = useCities(city, initialCities);
  const selectedCity = cityName(city, cities);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = filtersToSearchParams({
      city,
      q,
      maxRent: maxRent ? Number(maxRent) : undefined,
      roomType: [],
      amenities: [],
    });
    router.push(`/rooms?${params}`);
  }

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["home-rooms", city],
    queryFn: () => searchRooms({ city, sort: "newest", limit: 3 }),
    initialData: city === DEFAULT_CITY ? initialFeaturedRooms : undefined,
    staleTime: 2 * 60 * 1000,
  });

  return (
    <>
      <section
        aria-labelledby="home-heading"
        className="relative isolate flex min-h-[650px] flex-col items-center bg-[#122e62] px-4 pt-26 pb-53 text-center text-white md:min-h-[clamp(450px,40vw,680px)] md:justify-center md:py-20"
      >
        <picture className="absolute inset-0 -z-10 md:top-auto md:h-[min(100%,40vw)] md:mask-t-from-85% md:mask-t-to-100% xl:mask-none">
          <source media="(max-width: 767px)" srcSet="/campus/mobile.webp" />
          <Image
            src="/campus/hero.webp"
            alt=""
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
            className="object-bottom min-[380px]:object-cover md:object-fill 2xl:object-cover"
          />
        </picture>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-[#051229]/70 via-[#0b193a]/15 to-transparent" />
        <h1
          id="home-heading"
          className="max-w-[9em] text-balance font-story text-[clamp(2.8rem,11vw,3.8rem)] leading-[1.02] font-medium tracking-[-0.045em] md:max-w-none md:text-[clamp(3rem,5.4vw,5.75rem)]"
        >
          Find your home near campus
        </h1>
        <p className="mt-3 max-w-[23em] text-base leading-snug text-balance text-white/95 md:max-w-none md:text-lg lg:text-xl">
          Rooms, PGs and flats directly from owners. Zero brokerage.
        </p>

        <form
          onSubmit={handleSearch}
          role="search"
          aria-label="Room search"
          className="motion-safe:animate-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-safe:ease-out mt-7 grid w-full max-w-md grid-cols-2 items-center gap-y-3 rounded-[26px] bg-white p-3 text-left text-midnight shadow-[0_12px_40px_#04143640] ring-5 ring-white/15 [color-scheme:light] md:mt-8 md:max-w-[min(900px,85vw)] lg:mt-10 md:grid-cols-[1fr_1.65fr_1fr_auto] md:rounded-full md:p-2.5 lg:pl-4"
        >
          <div className="relative flex min-w-0 items-center gap-2 rounded-full px-2 py-1 focus-within:ring-2 focus-within:ring-[#214684] lg:gap-3 lg:px-5">
            <RiMapPinLine aria-hidden="true" className="size-5 shrink-0 lg:size-6" />
            <div className="min-w-0 flex-1">
              <label htmlFor="home-city" className="block text-sm font-bold">
                City
              </label>
              <select
                id="home-city"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  setQ("");
                }}
                className="w-full appearance-none truncate bg-transparent pr-5 text-base text-[#515b70] outline-none md:text-sm lg:text-base"
              >
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <RiArrowDownSLine
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-1.5 size-4 lg:right-5"
              />
            </div>
          </div>

          <div className="col-span-2 row-start-2 flex min-w-0 items-center gap-2 border-t border-slate-200 px-2 pt-3 md:col-span-1 md:col-start-2 md:row-start-1 md:border-x md:border-t-0 md:px-4 md:pt-0 lg:gap-3 lg:px-6">
            <RiGraduationCapLine aria-hidden="true" className="size-5 shrink-0 lg:size-6" />
            <div className="min-w-0 flex-1">
              <label htmlFor="home-q" className="block text-sm font-bold">
                College or locality
              </label>
              <SearchSuggestInput
                id="home-q"
                name="q"
                city={city}
                value={q}
                onChange={setQ}
                placeholder="Enter college or area"
                className="h-6 rounded border-none bg-transparent p-0 text-base text-midnight placeholder:text-[#515b70] focus-visible:ring-2 focus-visible:ring-[#214684] md:text-sm lg:text-base"
              />
            </div>
          </div>

          <div className="col-start-2 row-start-1 flex min-w-0 items-center gap-2 border-l border-slate-200 pl-3 md:col-start-3 md:border-0 md:px-4 lg:gap-3 lg:px-6">
            <RiWallet3Line aria-hidden="true" className="size-5 shrink-0 lg:size-6" />
            <div className="min-w-0">
              <label htmlFor="home-budget" className="block text-sm font-bold">
                Max rent<span className="sr-only"> per month in rupees</span>
              </label>
              <input
                id="home-budget"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="₹ / month"
                value={maxRent}
                onChange={(event) => setMaxRent(event.target.value)}
                className="h-6 w-full rounded text-base text-midnight outline-[#214684] placeholder:text-[#515b70] md:text-sm lg:text-base"
              />
            </div>
          </div>
          <Button
            type="submit"
            variant="sun"
            className="col-span-2 h-12 gap-2 px-5 text-[15px] font-bold focus-visible:ring-[#214684] md:col-span-1 md:h-14 lg:px-7"
          >
            <RiSearchLine aria-hidden="true" className="size-5" />
            Search rooms
          </Button>
        </form>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-14 px-5 py-10 sm:px-8 md:space-y-20 md:py-14 lg:px-16">
        <CityDirectory cities={cities} />

        <section aria-labelledby="new-rooms">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 id="new-rooms" className="text-2xl font-semibold tracking-tight sm:text-[34px]">
              New in {selectedCity}
            </h2>
            <Link
              href={`/rooms?city=${encodeURIComponent(city)}&sort=newest`}
              className="flex shrink-0 items-center gap-2 text-sm font-semibold hover:underline"
            >
              View all <RiArrowRightLine aria-hidden="true" className="size-4" />
            </Link>
          </div>
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-3" aria-busy="true" aria-label="Loading rooms">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-video rounded-2xl" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              className="rounded-2xl"
              title="Could not load featured rooms"
              error={error}
              onRetry={() => refetch()}
            />
          ) : data?.items.length ? (
            <div className="grid gap-6 md:grid-cols-3">
              {data.items.map((room) => (
                <Link
                  key={room.id}
                  href={`/rooms/${room.id}`}
                  className="group min-w-0 rounded-2xl"
                >
                  <div className="relative aspect-video overflow-hidden rounded-2xl bg-secondary">
                    <RoomPhoto src={room.coverImageUrl} alt="" roomType={room.roomType} />
                  </div>
                  <h3 className="mt-4 truncate text-lg font-semibold group-hover:underline">
                    {room.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-ink">
                    {room.locality}, {selectedCity} · {formatGenderPolicy(room.genderPolicy)}
                  </p>
                  <p className="mt-2 text-sm text-muted-ink">
                    <strong className="text-lg text-ink">{formatRupees(room.rentPaise)}</strong> /
                    month{room.tenancyType === "per_bed" && " per bed"}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted-ink">
              No rooms listed in {selectedCity} yet.{" "}
              <a href="#cities" className="font-semibold text-ballpoint underline">
                Try another city
              </a>
            </p>
          )}
        </section>

        <RoommateBanner />
        <AppDownload />
        <LandingExplainer />
      </div>
    </>
  );
}
