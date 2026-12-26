import type { Sql } from "postgres";
import { openDatabase } from "./connect.mjs";

const globalForDb = globalThis as unknown as { avamSql?: Promise<Sql> };

export function db(): Promise<Sql> {
  globalForDb.avamSql ??= openDatabase().catch((error) => {
    globalForDb.avamSql = undefined; // try again on the next request
    throw error;
  });
  return globalForDb.avamSql;
}

export const isDuplicate = (error: unknown) => (error as { code?: string }).code === "23505";
