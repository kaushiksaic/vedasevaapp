import { Pool, type QueryResultRow } from "pg";

const globalForPg = globalThis as unknown as { pgPool?: Pool };

function sslOption() {
  const v = process.env.DATABASE_SSL;
  if (v === "true") return { rejectUnauthorized: true };
  if (v === "no-verify") return { rejectUnauthorized: false };
  return undefined;
}

function getPool(): Pool {
  if (!globalForPg.pgPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    globalForPg.pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: sslOption(),
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForPg.pgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  return getPool().query<T>(text, params);
}
