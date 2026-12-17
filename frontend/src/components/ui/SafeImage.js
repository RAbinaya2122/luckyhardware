"use client";

import { useState } from "react";
import Image from "next/image";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";

/**
 * Resilient wrapper around next/image that loads Supabase Storage / remote
 * images directly (avoiding Next.js /_next/image failures on NAT64/IPv6
 * networks) and automatically falls back to a safe inline placeholder if an
 * image URL is missing or fails to load.
 */
export default function SafeImage({
  src,
  alt,
  fallbackSrc = FALLBACK_IMAGE_DATA_URI,
  unoptimized,
  onError,
  ...props
}) {
  const [erroredSrc, setErroredSrc] = useState(null);

  const hasValidSrc = typeof src === "string" && src.trim().length > 0;
  const resolvedSrc =
    hasValidSrc && erroredSrc !== src ? src.trim() : fallbackSrc;
  const shouldBypassOptimizer =
    resolvedSrc.startsWith("data:") ||
    resolvedSrc.startsWith("http://") ||
    resolvedSrc.startsWith("https://");

  return (
    <Image
      {...props}
      src={resolvedSrc}
      alt={alt || "Product image"}
      unoptimized={unoptimized ?? shouldBypassOptimizer}
      onError={(e) => {
        if (hasValidSrc && erroredSrc !== src) {
          setErroredSrc(src);
        }
        if (onError) onError(e);
      }}
    />
  );
}
