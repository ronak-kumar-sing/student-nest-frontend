import type { Metadata } from "next";
import { HomeHero } from "@/components/home/home-hero";
import { fetchPublicLandingSeed } from "@/lib/api/server-landing";

export const metadata: Metadata = {
  title: "Student Nest: rooms near your college, straight from the owner",
  description:
    "Find rooms and PGs near your college in Indore, Bhopal and Pune, listed directly by their owners. No brokers.",
};

export const revalidate = 300;

export default async function HomePage() {
  const { initialCities, initialFeaturedRooms } = await fetchPublicLandingSeed();
  return (
    <HomeHero
      initialCities={initialCities}
      initialFeaturedRooms={initialFeaturedRooms}
    />
  );
}
