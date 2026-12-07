import "server-only";
import postgres from "postgres";

/**
 * The admin portal's Neon database (qx-community-admin owns the schema). The
 * site reads its listings from it and writes form submissions into it.
 */
const cache = globalThis as unknown as { __siteSql?: postgres.Sql };

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

export function db() {
  return (cache.__siteSql ??= postgres(process.env.DATABASE_URL!, { prepare: false, max: 2, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} }));
}
