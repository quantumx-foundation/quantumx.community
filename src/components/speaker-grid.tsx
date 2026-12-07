import Image from "next/image";

/** `place` is a second line under the title (the city, for crew). */
export type Portrait = { name: string; title: string; place?: string; image: string | null };

/** "Priya Nair" → "PN": the stand-in when there's no photo yet. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .filter((c) => /\p{L}/u.test(c))
    .slice(0, 2)
    .join("")
    .toUpperCase();

/**
 * Portrait grid.
 * Anything passed as children is appended as a final grid item. `eager` loads
 * the first few photos straight away, for a grid that opens the page.
 */
export function SpeakerGrid({
  items,
  eager = 0,
  children,
}: {
  items: Portrait[];
  eager?: number;
  children?: React.ReactNode;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-6">
      {items.map((person, i) => (
        <li key={person.image ?? `${person.name}-${i}`}>
          <div className="relative aspect-[4/5] overflow-hidden bg-panel">
            {person.image ? (
              <Image
                src={person.image}
                alt={person.name}
                fill
                loading={i < eager ? "eager" : undefined}
                sizes="(min-width: 1024px) 180px, 45vw"
                className="object-cover object-[50%_30%]"
              />
            ) : (
              <div aria-hidden className="scanlines flex h-full items-center justify-center border border-line">
                <span className="font-pixel text-4xl tracking-[0.1em] text-purple/70">{initials(person.name) || "QX"}</span>
              </div>
            )}
          </div>
          <p className="mt-4 leading-snug [overflow-wrap:anywhere]">{person.name}</p>
          {person.title && <p className="mt-1 text-sm leading-snug text-muted">{person.title}</p>}
          {person.place && (
            <p title={person.place} className="line-clamp-2 text-sm leading-snug text-muted [overflow-wrap:anywhere]">
              {person.place}
            </p>
          )}
        </li>
      ))}
      {children}
    </ul>
  );
}
