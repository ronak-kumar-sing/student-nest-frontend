"use client";

import React, { useState } from "react";
import Image from "next/image";
import { RiBuilding2Line } from "@remixicon/react";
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
  const error = Boolean(src && failedSrc === src);

  if (!src || error) {
    const typeLabel = roomType ? formatRoomType(roomType) : "Room photo";

    return (
      <div
        role="img"
        aria-label={alt || `${typeLabel} placeholder`}
        className={cn(
          "relative flex flex-col items-center justify-center overflow-hidden bg-card border border-hairline text-ink select-none",
          fill ? "absolute inset-0 size-full" : "size-full",
          className
        )}
      >
        {/* Subtle architectural drafting grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              "linear-gradient(to right, color-mix(in srgb, var(--ink) 8%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ink) 8%, transparent) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        {/* Corner blueprint frame marks */}
        <div
          aria-hidden="true"
          className="relative z-10 flex flex-col items-center gap-1 rounded-sm border border-control-border/70 bg-paper/95 px-3 py-2 text-center shadow-2xs"
        >
          <RiBuilding2Line className="size-5 text-ballpoint" aria-hidden="true" />
          <span className="font-heading text-xs font-semibold tracking-tight text-ink">
            {typeLabel}
          </span>
          <span className="text-[11px] leading-tight text-muted-ink">
            Photo unavailable
          </span>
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
        priority={priority}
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
      priority={priority}
      onError={() => setFailedSrc(src)}
      className={cn("object-cover", className)}
    />
  );
}
