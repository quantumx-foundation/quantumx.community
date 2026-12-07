import Link from "next/link";
import { BitStrip } from "./animations";
import { DiscordGate } from "./discord-gate";
import { LogoMark } from "./logo-mark";
import { PixelLogo } from "./pixel-logo";
import { container } from "./ui";
import { EVENTS_EMAIL, FOUNDATION_URL, listNames, navLinks, socials } from "@/lib/site";
import { getChapters } from "@/server/content";

const groups = [
  {
    title: "Explore",
    links: [...navLinks, { label: "Play", href: "/play" }],
  },
  {
    title: "Get involved",
    links: [
      { label: "Start a chapter", href: "/chapters/apply" },
      { label: "Volunteer", href: "/crew" },
      { label: "Event support", href: "/events/support" },
      { label: "Code of conduct", href: "/code-of-conduct" },
    ],
  },
];

export async function SiteFooter() {
  const { liveChapters, formingChapters } = await getChapters();
  return (
    <footer className="mt-24">
      <div className={`${container} grid gap-12 py-16 lg:grid-cols-[1.4fr_3fr]`}>
        <div>
          <LogoMark className="mb-6 h-10 w-auto text-purple" />
          <PixelLogo size="sm" />
          <p className="mt-8 max-w-xs text-sm text-muted">
            Live in {listNames(liveChapters)}. {formingChapters.length} chapters forming. A community of the{" "}
            <a href={FOUNDATION_URL} className="text-fg underline decoration-dotted underline-offset-4 hover:text-purple">
              QuantumX Foundation
            </a>
            .
          </p>
          <div className="mt-8">
            <DiscordGate source="footer" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-12 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="font-mono text-xs uppercase tracking-wider text-muted">{group.title}</p>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-purple">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-muted">Elsewhere</p>
            <ul className="mt-4 space-y-3">
              {socials.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="hover:text-purple">
                    {link.label} ↗
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${EVENTS_EMAIL}`} className="break-all hover:text-purple">
                  {EVENTS_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <p className={`${container} pb-8 text-sm text-muted`}>© {new Date().getFullYear()} QuantumX Community</p>
      <BitStrip />
    </footer>
  );
}
