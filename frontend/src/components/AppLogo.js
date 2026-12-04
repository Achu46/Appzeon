"use client";

import Image from "next/image";

export default function AppLogo({
  compact = false,
  onGradient = false,
  className = "",
}) {
  if (compact) {
    return (
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white p-1 shadow-sm ${className}`}
      >
        <Image
          src="/appzeon-small-logo.png"
          alt="Appzeon"
          width={32}
          height={32}
          priority
          className="h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-xl transition-colors ${
        onGradient
          ? "bg-white/95 px-3 py-1.5 shadow-sm"
          : "dark:bg-white/95 dark:px-2.5 dark:py-1"
      } ${className}`}
    >
      <Image
        src="/appzeon-logo.png"
        alt="Appzeon"
        width={148}
        height={36}
        priority
        className="h-7 sm:h-8 w-auto object-contain select-none"
      />
    </span>
  );
}
