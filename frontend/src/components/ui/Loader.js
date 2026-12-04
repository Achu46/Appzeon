"use client";

import Skeleton from "./Skeleton";

export default function Loader({ label = "Loading..." }) {
  return (
    <div
      className="space-y-3 py-4"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}
