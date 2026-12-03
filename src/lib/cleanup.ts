import { sql } from "./db";

export async function deleteStaleDrafts(olderThanDays = 3): Promise<number> {
    const rows = await sql`
    DELETE FROM orders
    WHERE status = 'draft'
      AND created_at < now() - make_interval(days => ${olderThanDays}::int)
    RETURNING id
  `;
    return rows.length;
}