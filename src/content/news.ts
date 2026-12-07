import type { FlagCode } from "@/lib/site";

export type NewsKind = "Community" | "On the road" | "Launch";

export type NewsItem = {
  date: string;
  displayDate: string;
  title: string;
  summary: string;
  /** /media/public/news/..., or null until one is uploaded in the admin. */
  image: string | null;
  url: string;
  country: FlagCode | null;
  kind: NewsKind;
};

/* News is managed in the admin portal (Website > News); see src/server/content.ts. */
