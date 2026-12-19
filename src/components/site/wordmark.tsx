import Image from "next/image";
import Link from "next/link";
import icon from "@/app/icon.svg";

export function Wordmark() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 text-[21px] font-bold tracking-[-0.055em] whitespace-nowrap sm:text-2xl"
    >
      <Image src={icon} alt="" width={36} height={36} className="size-8 sm:size-9" />
      Student Nest
    </Link>
  );
}
