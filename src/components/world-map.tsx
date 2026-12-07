import { LAND, WORLD } from "@/content/world";
import { listNames, type Chapter, type FlagCode } from "@/lib/site";
import { getChapters } from "@/server/content";

/** Which side of its pin a label sits on, where the default (right) would collide. */
const labelSide: Partial<Record<FlagCode, "left" | "right">> = {
  in: "left",
  gb: "left",
  sa: "left",
  my: "left",
  au: "left",
};

/** Nudges for pins close enough that their labels would overlap. */
const labelShift: Partial<Record<FlagCode, number>> = { my: 1.4, sg: 1.2, sa: 0.6, ae: -0.6 };

function toCell(lat: number, lng: number) {
  return { x: (lng + 180) / WORLD.step, y: (WORLD.latMax - lat) / WORLD.step };
}

/** Land cells, merged into one path so the map is a single element rather than thousands. */
const landPath = LAND.flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === "#" ? [`M${x + 0.2} ${y + 0.2}h0.6v0.6h-0.6z`] : [])),
).join("");

type Label = { key: string; text: string; flag: FlagCode | null; live: boolean; x: number; y: number };

/**
 * One label per country: a country with one chapter is labelled with the
 * chapter's name, one with several (India's cities sit too close to label one
 * by one) with the country's name, at its first chapter's pin.
 */
function labelsFor(chapters: Chapter[]): Label[] {
  const groups = new Map<string, Chapter[]>();
  for (const c of chapters) groups.set(c.country || c.slug, [...(groups.get(c.country || c.slug) ?? []), c]);
  return [...groups.entries()].map(([key, group]) => {
    const { x, y } = toCell(group[0].pin!.lat, group[0].pin!.lng);
    return { key, text: group.length > 1 ? key : group[0].name, flag: group[0].flag, live: group.some((c) => c.status === "live"), x, y };
  });
}

/** Dot-matrix world map with a pin per chapter: solid and pulsing when live, hollow while forming. */
export async function WorldMap() {
  const { chapters: all, live, forming } = await getChapters();
  const chapters = all.filter((c) => c.pin);
  return (
    <figure>
      <svg
        viewBox={`0 0 ${WORLD.cols} ${WORLD.rows}`}
        role="img"
        aria-label={`World map of QuantumX chapters: live in ${listNames(live)}, forming in ${listNames(forming)}.`}
        className="block h-auto w-full"
      >
        <path d={landPath} className="fill-muted/30" />
        {chapters.map((chapter) => {
          const { x, y } = toCell(chapter.pin!.lat, chapter.pin!.lng);
          const isLive = chapter.status === "live";
          return (
            <g key={chapter.slug}>
              <title>{`${chapter.name}: ${isLive ? "live" : "forming"}`}</title>
              {isLive && <rect x={x - 0.6} y={y - 0.6} width={1.2} height={1.2} className="pin-pulse fill-purple" />}
              <rect
                x={x - 0.6}
                y={y - 0.6}
                width={1.2}
                height={1.2}
                strokeWidth={0.3}
                className={isLive ? "fill-purple" : "fill-bg stroke-purple"}
              />
            </g>
          );
        })}
        {labelsFor(chapters).map((label) => {
          const left = label.flag != null && labelSide[label.flag] === "left";
          return (
            <text
              key={label.key}
              aria-hidden
              x={left ? label.x - 1.6 : label.x + 1.6}
              y={label.y + (label.flag ? (labelShift[label.flag] ?? 0) : 0)}
              textAnchor={left ? "end" : "start"}
              dominantBaseline="middle"
              fontSize={2}
              className={`hidden font-pixel uppercase sm:inline ${label.live ? "fill-purple" : "fill-muted"}`}
            >
              {label.text}
            </text>
          );
        })}
      </svg>
      <figcaption className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-wider text-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 bg-purple" /> Live
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 border border-purple" /> Forming
        </span>
      </figcaption>
    </figure>
  );
}
