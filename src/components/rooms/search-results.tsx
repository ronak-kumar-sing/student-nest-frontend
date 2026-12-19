"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { searchRooms, type RoomCard } from "@/lib/api";
import {
  parseSearchParams,
  filtersToSearchParams,
  filtersToApiQuery,
  cityName,
  type RoomFilters,
} from "@/lib/search-params";
import { FiltersForm } from "./filters-form";
import { RoomSearchMap } from "./room-map";
import { RoomRow } from "./room-row";
import { LoadingState } from "@/components/states/loading-state";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { RiFilter3Line, RiListUnordered, RiMap2Line } from "@remixicon/react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCities } from "@/hooks/use-cities";
import { useAuth } from "@/lib/auth/auth-provider";
import { cn } from "@/lib/utils";

export function SearchResults() {
  const searchParams = useSearchParams();
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const { status: authStatus, firebaseUser, role } = useAuth();

  const mapView = searchParams.get("view") === "map";
  const filters = parseSearchParams(searchParams);
  const { cities } = useCities(filters.city);
  // The URL updates on every keystroke; the API is queried once typing pauses
  // (guests are limited to 60 searches a minute).
  // Debounce the serialized params (a stable string) to avoid re-render loops.
  const debouncedParams = useDebouncedValue(searchParams.toString(), 400);
  const queryFilters = parseSearchParams(new URLSearchParams(debouncedParams));

  const updateFilters = (nextFilters: RoomFilters, showMap = mapView) => {
    const params = filtersToSearchParams(nextFilters);
    if (showMap) params.set("view", "map");
    const qs = params.toString();
    // Both filters and view are read on the client. Avoid a server navigation for each edit.
    window.history.replaceState(null, "", `/rooms${qs ? `?${qs}` : ""}`);
  };

  const handleClearFilters = () => {
    updateFilters({
      city: filters.city,
      roomType: [],
      amenities: [],
    });
  };

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    // Results carry a per-user isFavorite flag: key by user, wait for auth to settle.
    queryKey: ["rooms", queryFilters, firebaseUser?.uid ?? "guest"],
    enabled: authStatus !== "loading",
    queryFn: async ({ pageParam }) => {
      const apiQuery = filtersToApiQuery(queryFilters);
      return await searchRooms({
        ...apiQuery,
        cursor: pageParam,
        limit: 12,
      });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.hasMore && typeof lastPage.nextCursor === "string") {
        return lastPage.nextCursor;
      }
      return undefined;
    },
  });

  const isLoading = isPending || authStatus === "loading";
  const allRooms: RoomCard[] = React.useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );
  const total = data?.pages[0]?.total ?? allRooms.length;
  const facets = data?.pages[0]?.facets;
  const currentCityName = cityName(filters.city, cities);

  // Count active non-default filters
  let activeFiltersCount = 0;
  if (filters.q) activeFiltersCount++;
  if (filters.minRent !== undefined) activeFiltersCount++;
  if (filters.maxRent !== undefined) activeFiltersCount++;
  if (filters.roomType.length > 0) activeFiltersCount += filters.roomType.length;
  if (filters.genderPolicy) activeFiltersCount++;
  if (filters.amenities.length > 0) activeFiltersCount += filters.amenities.length;
  if (filters.tenancyType) activeFiltersCount++;
  if (filters.food) activeFiltersCount++;
  if (filters.sort && filters.sort !== "newest") activeFiltersCount++;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className={cn(
          "flex min-w-0 flex-1 flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-4",
          role === "owner" && "basis-full sm:basis-0"
        )}>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink wrap-anywhere min-[410px]:text-title sm:text-display">
            Rooms in {currentCityName}
          </h1>
          <p role="status" className="shrink-0 text-caption text-muted-ink">
            {isLoading ? "Searching…" : !isError && `${total} ${total === 1 ? "room" : "rooms"}`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Results view"
          className={cn(
            "mr-auto flex rounded-full border border-hairline bg-card p-1 sm:mr-0",
            role !== "owner" && "hidden md:flex"
          )}
        >
          {[
            { label: "List", icon: RiListUnordered, active: !mapView },
            { label: "Map", icon: RiMap2Line, active: mapView },
          ].map(({ label, icon: Icon, active }) => (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilters(filters, label === "Map")}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-ink hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-sun aria-pressed:text-midnight sm:px-4"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                className="h-11 gap-2 rounded-full border-control-border bg-card px-4 text-ink lg:hidden"
              />
            }
          >
            <RiFilter3Line className="size-4" aria-hidden="true" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="rounded-full bg-sun px-1.5 text-caption font-semibold text-midnight">
                {activeFiltersCount}
              </span>
            )}
          </SheetTrigger>
          <SheetContent
            side="left"
            className="overflow-y-auto overscroll-contain bg-card px-5 pt-4 data-[side=left]:w-[90%]"
          >
            <FiltersForm
              filters={filters}
              facets={facets}
              onChange={updateFilters}
              onClear={handleClearFilters}
              onCloseSheet={() => setMobileSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <aside
          aria-label="Filters"
          className="sticky top-24 hidden max-h-[calc(100dvh-7.5rem)] overflow-y-auto rounded-2xl border border-hairline bg-card p-5 lg:block"
        >
          <FiltersForm
            filters={filters}
            facets={facets}
            onChange={updateFilters}
            onClear={handleClearFilters}
          />
        </aside>

        <section className="min-w-0" aria-label="Search results">
          {/* Loading State */}
          {isLoading && <LoadingState message="Loading rooms" rows={4} />}

          {/* Error State */}
          {isError && (
            <ErrorState
              title="Could not load rooms"
              error={error}
              onRetry={() => refetch()}
            />
          )}

          {/* Empty State */}
          {!isLoading && !isError && allRooms.length === 0 && (
            <EmptyState
              title="No rooms match these filters"
              body="Try increasing your budget, clearing some filters, or checking a nearby locality."
              action={
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="border-control-border"
                >
                  Clear filters
                </Button>
              }
            />
          )}

          {/* Both views share the same paginated results. */}
          {!isLoading && !isError && allRooms.length > 0 && (
            <div className="space-y-6">
              {mapView ? (
                <RoomSearchMap rooms={allRooms} />
              ) : (
                <ol className="space-y-4">
                  {allRooms.map((room) => (
                    <RoomRow key={room.id} room={room} />
                  ))}
                </ol>
              )}

              {/* Show more button */}
              {hasNextPage && (
                <div className="flex justify-center pt-4">
                  <Button
                    variant="outline"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="h-11 rounded-full border-control-border px-6 text-ink hover:bg-muted"
                  >
                    {isFetchingNextPage ? "Loading more..." : "Show more rooms"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
