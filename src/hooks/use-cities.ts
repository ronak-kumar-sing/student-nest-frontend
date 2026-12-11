"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchCities, type CityDto } from "@/lib/api";
import { CITIES, cityName } from "@/lib/search-params";

export interface CityOption {
  slug: string;
  name: string;
  state?: string;
  listingCount?: number;
}

export function buildCityOptions(
  apiCities?: CityDto[],
  selectedSlug?: string | null
): CityOption[] {
  const bySlug = new Map<string, CityOption>();

  if (apiCities && apiCities.length > 0) {
    for (const c of apiCities) {
      const slug = c.slug.trim().toLowerCase();
      if (!slug) continue;
      bySlug.set(slug, {
        slug,
        name: c.name || cityName(slug),
        state: c.state,
        listingCount: c.listingCount,
      });
    }
  }

  for (const fallback of CITIES) {
    const slug = fallback.slug.toLowerCase();
    if (!bySlug.has(slug)) {
      bySlug.set(slug, {
        slug,
        name: fallback.name,
      });
    }
  }

  if (selectedSlug) {
    const slug = selectedSlug.trim().toLowerCase();
    if (slug && !bySlug.has(slug)) {
      bySlug.set(slug, {
        slug,
        name: cityName(slug),
      });
    }
  }

  return Array.from(bySlug.values());
}

export function useCities(selectedSlug?: string | null, initialData?: CityDto[]) {
  const query = useQuery({
    queryKey: ["search", "cities"],
    queryFn: () => searchCities(),
    initialData,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const cities = useMemo(
    () => buildCityOptions(query.data, selectedSlug),
    [query.data, selectedSlug]
  );

  return {
    cities,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}
