import { env } from "@/lib/env";
import type { CityDto, SearchRoomsResponse } from "./index";

export interface PublicLandingSeed {
  initialCities?: CityDto[];
  initialFeaturedRooms?: SearchRoomsResponse;
}

const LANDING_FETCH_TIMEOUT_MS = 4000;

async function fetchJsonWithTimeout<T>(url: string): Promise<T | undefined> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(LANDING_FETCH_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    if (!res.ok) return undefined;
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

/**
 * Fetches initial public landing cities & featured Indore handbills on the server
 * for Next.js ISR caching (revalidated every 5 minutes), so cold Render spin-downs
 * never block initial landing page rendering.
 */
export async function fetchPublicLandingSeed(): Promise<PublicLandingSeed> {
  const baseUrl = env.apiUrl.replace(/\/+$/, "");
  if (!baseUrl) return {};

  const [citiesRes, roomsRes] = await Promise.all([
    fetchJsonWithTimeout<CityDto[]>(`${baseUrl}/v1/search/cities`),
    fetchJsonWithTimeout<SearchRoomsResponse>(
      `${baseUrl}/v1/search/rooms?city=indore&sort=newest&limit=3`
    ),
  ]);

  return {
    initialCities: Array.isArray(citiesRes) ? citiesRes : undefined,
    initialFeaturedRooms:
      roomsRes && Array.isArray(roomsRes.items) ? roomsRes : undefined,
  };
}
