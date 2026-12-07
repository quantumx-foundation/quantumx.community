/**
 * A volunteer on the crew page. Managed in the admin portal: on a crew
 * member's profile, "On the crew page". Only active crew who agreed to be
 * shown appear; a photo is optional. See getCrew in src/server/content.ts.
 */
export type CrewMember = {
  name: string;
  /** What they do for the community, e.g. "Event volunteer". */
  role: string;
  city: string;
  /** Their photo, or null: the card then shows their initials. */
  image: string | null;
};
