export type Speaker = {
  name: string;
  title: string;
  /** /media/public/speakers/... */
  image: string;
};

/* The speaker wall is managed in the admin portal (Website > Speaker wall); see src/server/content.ts. */
