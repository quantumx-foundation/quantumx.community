import Image from "next/image";
import type { Moment } from "@/content/moments";

/** Full-bleed marquee of event photos that scrolls on its own. */
export function PhotoStrip({ moments }: { moments: Moment[] }) {
  return (
    <div className="group overflow-hidden">
      <div className="marquee flex w-max group-hover:[animation-play-state:paused]">
        {[0, 1].map((copy) =>
          moments.map((photo, i) => (
            <Image
              key={`${copy}-${photo.src}`}
              src={photo.src}
              width={photo.width}
              height={photo.height}
              alt={copy === 0 ? photo.alt || `Moment from a QuantumX community event, photo ${i + 1}` : ""}
              aria-hidden={copy === 1 || undefined}
              sizes="(min-width: 640px) 560px, 80vw"
              className="mr-4 h-64 w-auto shrink-0 object-cover sm:mr-8 sm:h-96"
            />
          )),
        )}
      </div>
    </div>
  );
}
