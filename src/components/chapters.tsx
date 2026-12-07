import Link from "next/link";
import { ArrowField } from "./animations";
import { BlankFlag, PixelFlag } from "./pixel-flag";
import { Button, Tag } from "./ui";
import { chapterPlace, listSome, type Chapter } from "@/lib/site";
import { getChapters } from "@/server/content";

function ChapterCard({ chapter, featured }: { chapter: Chapter; featured?: boolean }) {
  const live = chapter.status === "live";
  return (
    <article
      className={`group relative flex flex-col border border-line bg-panel p-5 pt-12 sm:p-6 sm:pt-14 ${
        featured ? "col-span-2" : ""
      }`}
    >
      <div className="absolute left-0 top-0">
        {live ? <Tag>● Live</Tag> : <Tag tone="outline">Forming</Tag>}
      </div>
      <div className="flex flex-1 items-center justify-center py-4">
        {!chapter.flag ? (
          <BlankFlag className={`w-full opacity-70 ${featured ? "max-w-72" : "max-w-40"}`} />
        ) : live ? (
          <PixelFlag code={chapter.flag} className={`w-full ${featured ? "max-w-72" : "max-w-40"}`} />
        ) : (
          // Forming flags sit in brand purple and show their real colours on hover.
          <div className="grid w-full max-w-40 [&>*]:col-start-1 [&>*]:row-start-1">
            <PixelFlag code={chapter.flag} tone="brand" className="w-full transition-opacity duration-500 group-hover:opacity-0" />
            <PixelFlag code={chapter.flag} decorative className="w-full opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          </div>
        )}
      </div>
      <h3 className="mt-6 text-lg leading-tight">{chapter.name}</h3>
      <p className="mt-0.5 font-mono text-xs uppercase tracking-wider text-muted">{chapterPlace(chapter)}</p>
      <p className="mt-2 text-sm text-muted">{chapter.summary}</p>
    </article>
  );
}

/** Closes the grid with a slot for a city or campus we haven't named. */
function OpenChapterCard() {
  return (
    <Link
      href="/chapters/apply"
      className="group scanlines relative flex flex-col border border-line p-5 pt-12 transition-colors hover:border-purple sm:p-6 sm:pt-14"
    >
      <div className="absolute left-0 top-0">
        <Tag tone="outline">Open</Tag>
      </div>
      <div className="flex flex-1 items-center justify-center py-4">
        <BlankFlag className="w-full max-w-40 opacity-70 transition-opacity group-hover:opacity-100" />
      </div>
      <h3 className="mt-6 text-lg leading-tight">Bring your city or campus</h3>
      <p className="mt-2 text-sm text-muted">
        Not on the map yet? Start a chapter where you are.
      </p>
      <span className="mt-3 font-pixel text-xs uppercase tracking-[0.2em] text-purple">Apply &rarr;</span>
    </Link>
  );
}

export async function ChapterGrid() {
  const { chapters } = await getChapters();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-5">
      {chapters.map((chapter, i) => (
        <ChapterCard key={chapter.slug} chapter={chapter} featured={i === 0 && chapter.status === "live"} />
      ))}
      <OpenChapterCard />
    </div>
  );
}

const cityCard = "relative flex flex-col border border-line p-5 pt-12 sm:p-6 sm:pt-14";
const cityLink = "mt-5 inline-block font-pixel text-xs uppercase tracking-[0.2em] text-purple hover:text-fg";

/**
 * Forming chapters, each still looking for the person who runs it, plus an
 * open card for the cities and campuses we haven't named.
 */
export async function LeadBoard() {
  const { forming } = await getChapters();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {forming.map((chapter) => (
        <article key={chapter.slug} className={`${cityCard} bg-panel`}>
          <div className="absolute left-0 top-0">
            <Tag tone="outline">Lead wanted</Tag>
          </div>
          {chapter.flag ? (
            <PixelFlag code={chapter.flag} decorative className="absolute right-5 top-4 w-10 sm:right-6" />
          ) : (
            <BlankFlag className="absolute right-5 top-4 w-10 opacity-70 sm:right-6" />
          )}
          <h3 className="text-2xl tracking-tight">{chapter.name}</h3>
          <p className="mt-0.5 font-mono text-xs uppercase tracking-wider text-muted">{chapterPlace(chapter)}</p>
          <p className="mt-2 text-sm text-muted">
            No lead yet. Take the first meetup and the chapter is yours to run.
          </p>
          <Link href="/chapters/apply" className={cityLink}>
            Lead {chapter.name} →
          </Link>
        </article>
      ))}
      <article className={`${cityCard} scanlines`}>
        <div className="absolute left-0 top-0">
          <Tag tone="outline">Open</Tag>
        </div>
        <h3 className="text-2xl tracking-tight text-muted">Your city or campus</h3>
        <p className="mt-2 text-sm text-muted">
          The named ones are where we have momentum, not a limit. Tell us yours and we&apos;ll start there.
        </p>
        <Link href="/chapters/apply" className={cityLink}>
          Name yours →
        </Link>
      </article>
    </div>
  );
}

/** Arrow-field banner inviting people to lead a forming chapter. */
export async function StartChapterBanner({ href = "/chapters/apply" }: { href?: string }) {
  const { forming } = await getChapters();
  return (
    <section aria-labelledby="start-banner-title" className="relative py-12">
      <ArrowField />
      <div className="absolute inset-0 flex items-center justify-center px-4">
        <div className="flex max-w-2xl flex-col items-center gap-5 bg-bg px-5 py-6 text-center sm:gap-6 sm:px-12 sm:py-10">
          <h2 id="start-banner-title" className="text-3xl tracking-tight sm:text-5xl">
            New chapters are forming now
          </h2>
          <p className="max-w-md text-muted">
            We&apos;re looking for chapter leads in {listSome(forming)}. Or bring QuantumX to your own city or
            campus.
          </p>
          <Button href={href}>Start a chapter</Button>
        </div>
      </div>
    </section>
  );
}
