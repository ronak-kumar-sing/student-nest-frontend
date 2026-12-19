import React from "react";
import { cn } from "@/lib/utils";

export interface HandbillProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "marigold" | "pink" | "mint";
  tilt?: number;
  pinned?: boolean;
  animationDelayMs?: number;
  children: React.ReactNode;
}

export function Handbill({
  tone = "marigold",
  tilt = 0,
  pinned = false,
  animationDelayMs,
  children,
  className,
  style,
  ...props
}: HandbillProps) {
  const toneClasses = {
    marigold:
      "bg-marigold text-[var(--marigold-ink)] border-[var(--marigold-border)]",
    pink: "bg-pink-slip text-[var(--pink-slip-ink)] border-[var(--pink-slip-border)]",
    mint: "bg-mint-slip text-[var(--mint-slip-ink)] border-[var(--mint-slip-border)]",
  };

  const dynamicStyle: React.CSSProperties = {
    ...style,
    "--tilt": `${tilt}deg`,
    ...(animationDelayMs !== undefined ? { animationDelay: `${animationDelayMs}ms` } : {}),
  } as React.CSSProperties;

  return (
    <div
      className={cn(
        "handbill relative rounded-sm p-5 border shadow-sm",
        toneClasses[tone],
        pinned && "handbill-pinned",
        className
      )}
      style={dynamicStyle}
      {...props}
    >
      <div className="handbill-pin" aria-hidden="true" />
      {children}
    </div>
  );
}
