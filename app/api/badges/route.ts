/** GET /api/badges: the badge types (Teacher, TA, Officer), for legends and pickers. */

import { db } from "@/server/db";
import { json, route } from "@/server/http";
import { toBadge } from "@/server/queries/badges";

export const GET = route(async () => {
  const rows = await db.query.badgesTable.findMany({ orderBy: { id: "asc" } });
  return json({ badges: rows.map(toBadge) });
});
