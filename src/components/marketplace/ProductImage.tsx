"use client";

import { useCallback, useState } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

/** Product photo with the warm gradient placeholder when there's no image or it fails to load. */
export function ProductImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  // An image can fail before React hydrates and attaches onError, so check once it mounts.
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100">
        <Package className="h-12 w-12 text-orange-300 sm:h-16 sm:w-16" />
      </div>
    );
  }

  // Listing photos may be data URLs or remote images, so a plain img keeps both working.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={checkLoaded} src={src} alt={alt} onError={() => setFailed(true)} className={cn("h-full w-full object-cover", className)} />;
}
