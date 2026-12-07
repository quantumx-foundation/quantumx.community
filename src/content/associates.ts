/**
 * A logo on the home page's "Trusted associates" wall, managed in the admin
 * portal (Website, Partners). Most logos are white on transparent, so the
 * home page inverts them to sit on the light theme.
 *
 * `tall` gives square crests a taller box so they sit level with the wordmarks.
 * `dark` marks a logo that is already dark, so it is not inverted.
 */
export type Associate = { name: string; logo: string; url: string | null; tall: boolean; dark: boolean };
