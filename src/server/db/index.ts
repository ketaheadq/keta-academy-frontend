import "server-only";
import postgres from "postgres";

/**
 * The site's Postgres (local Docker in development, Supabase in production).
 * DATABASE_URL is a normal connection string; on Supabase use the pooler address
 * (port 6543, "transaction" mode). Prepared statements are off so the pooler works.
 */
function connect() {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error("DATABASE_URL is not set");
	// `next build` prerenders pages in several worker processes at once, each with its own pool.
	// A session-mode pooler caps clients (15 on Supabase), so during the build each worker keeps
	// to a small pool and lets go quickly; queries simply wait their turn inside the worker.
	const building = process.env.NEXT_PHASE === "phase-production-build";
	return postgres(url, {
		prepare: false,
		max: building ? 2 : Number(process.env.DATABASE_POOL_SIZE ?? 5),
		idle_timeout: building ? 5 : 20,
		connect_timeout: 10,
		// Supabase needs TLS; a local Docker Postgres does not.
		ssl: /localhost|127\.0\.0\.1|@db[:/]/.test(url) ? false : "require",
		transform: { undefined: null },
		// KETA_DB_DEBUG=1 logs every query (counting round trips when tuning a page).
		...(process.env.KETA_DB_DEBUG === "1" && {
			debug: (_connection: number, query: string) =>
				console.log(`[sql] ${query.replace(/\s+/g, " ").slice(0, 140)}`),
		}),
	});
}

type Sql = ReturnType<typeof connect>;
const globalForDb = globalThis as unknown as { ketaSql?: Sql };

/** One pool per server process (and one across hot reloads in development). */
export function db(): Sql {
	globalForDb.ketaSql ??= connect();
	return globalForDb.ketaSql;
}

/** A LIKE/ILIKE pattern that finds `text` anywhere; its own %, _ and \ match themselves. */
export function containsPattern(text: string) {
	const escaped = text.replace(/[\\%_]/g, String.raw`\$&`);
	return `%${escaped}%`;
}

export type { Sql };
