"use client";

import React, { useState } from "react";
import Image from "next/image";
import { formatRoomType } from "@/lib/api/format";
import { cn } from "@/lib/utils";

export interface RoomPhotoProps {
  src?: string | null;
  alt: string;
  roomType?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}

// The backend seed uses solid-colour swatches for these three filenames.
export function isSeedSwatch(src?: string | null) {
  return (
    !!src &&
    /\/properties\/seed_(demo_)?prop_\d+\/images\/[123]\.jpg(?:\?|$)/.test(
      src.replace(/%2f/gi, "/")
    )
  );
}

export function RoomPhoto({
  src,
  alt,
  roomType,
  fill = true,
  width,
  height,
  className,
  priority = false,
}: RoomPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc || isSeedSwatch(src)) {
    const art = roomType?.endsWith("bhk")
      ? "bg-[url('/campus/flat.webp')]"
      : roomType === "pg" || roomType === "shared_room" || roomType === "hostel"
        ? "bg-[url('/campus/shared.webp')]"
        : "bg-[url('/campus/room.webp')]";
    const typeLabel = roomType && formatRoomType(roomType);
    return (
      <div
        role="img"
        aria-label={alt || "Photo unavailable"}
        className={cn(
          "flex size-full items-end justify-center overflow-hidden bg-cover bg-center p-2 select-none",
          art,
          fill && "absolute inset-0",
          className
        )}
      >
        <div className="flex flex-wrap justify-center gap-x-1.5 rounded-lg bg-white/95 px-2 py-1 text-center text-xs text-midnight">
          {typeLabel && <strong>{typeLabel}</strong>}
          <span>Photo unavailable</span>
        </div>
      </div>
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        loading={priority ? "eager" : "lazy"}
        onError={() => setFailedSrc(src)}
        className={cn("object-cover", className)}
        sizes="(max-width: 640px) 160px, 240px"
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width || 320}
      height={height || 240}
      unoptimized
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailedSrc(src)}
      className={cn("object-cover", className)}
    />
  );
}
