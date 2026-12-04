/**
 * Counts are never stored (except view_count); they are computed from the
 * join tables. Lists count for a whole page at once with one GROUP BY per
 * count, instead of one query per row.
 */

import { count, inArray } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "@/server/db";

/** Returns a lookup from key → number of rows in `table` where `column` = key. */
export async function countBy(table: PgTable, column: PgColumn, keys: string[]) {
  const counts = new Map<string, number>();
  if (keys.length > 0) {
    const rows = await db
      .select({ key: column, n: count() })
      .from(table)
      .where(inArray(column, keys))
      .groupBy(column);
    for (const row of rows) counts.set(row.key as string, row.n);
  }
  return (key: string) => counts.get(key) ?? 0;
}
