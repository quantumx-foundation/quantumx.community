export const gigTypes = ["Full-time", "Internship", "PhD or research", "Part-time", "Contract"] as const;
export const orgTypes = ["Startup", "Corporate", "Academia", "Government"] as const;

/**
 * A role on the gig board. Gigs are managed in the admin portal (Gigs): roles
 * posted to us through /gigs, and the partner hub's Indian quantum roles,
 * shown with their permission. See getGigs in src/server/content.ts.
 */
export type Gig = {
  role: string;
  company: string;
  orgType: (typeof orgTypes)[number] | null;
  /** "Bengaluru, India", or "Anywhere" for fully remote roles. */
  location: string;
  /** Cities, for the location filter. */
  places: string[];
  setup: "On-site" | "Hybrid" | "Remote" | null;
  type: (typeof gigTypes)[number];
  /** Where to apply: the organisation's own listing. */
  url: string | null;
  /** YYYY-MM-DD, when known. */
  posted: string | null;
  /** YYYY-MM-DD. The listing drops off the board after this day. */
  closes: string | null;
  pay?: string | null;
  /** Who listed it: posted to us directly, or from our partner hub. */
  source: "QuantumX" | "Hub";
};
