import Image from "next/image";
import Link from "next/link";

export function RoommateBanner({ guestPage = false }: { guestPage?: boolean }) {
  const Heading = guestPage ? "h1" : "h2";
  return (
    <section
      id="features"
      aria-labelledby="roommate-heading"
      className="grid scroll-mt-28 overflow-hidden rounded-3xl bg-midnight text-white md:grid-cols-2"
    >
      <div className="relative aspect-[1.65] md:aspect-auto">
        <Image
          src="/campus/roommates.webp"
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1280px) 616px, (min-width: 768px) 50vw, 100vw"
        />
      </div>
      <div className="self-center p-7 sm:p-10 lg:p-14">
        <Heading
          id="roommate-heading"
          className="font-story text-[40px] leading-none font-medium tracking-tight lg:text-[52px]"
        >
          Find a roommate
        </Heading>
        <p className="mt-4 max-w-md leading-relaxed text-white/85">
          Early riser or night owl? Meet students in your city who share your budget, move-in plans
          and daily habits.
        </p>
        {guestPage && (
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
            Sign in with a student account to see matches. You’ll share contact details only when
            you both accept a request.
          </p>
        )}
        <Link
          href={guestPage ? "/login?next=%2Froommates" : "/roommates"}
          className="mt-7 inline-flex min-h-12 items-center rounded-full bg-sun px-6 text-sm font-bold text-midnight hover:bg-[#ffda77] focus-visible:outline-white"
        >
          {guestPage ? "Log in to find a roommate" : "Explore roommates"}
        </Link>
      </div>
    </section>
  );
}
