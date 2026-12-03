import type { APIRoute } from "astro";
import { sql } from "../../../lib/db";

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
    const token = cookies.get("cart")?.value;
    let count = 0;

    if (token) {
        const [row] = await sql`
      SELECT COALESCE(SUM(oi.quantity), 0)::int AS count
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.id
      WHERE o.cart_token = ${token} AND o.status = 'draft'
    `;
        count = (row?.count as number) ?? 0;
    }

    return new Response(JSON.stringify({ count }), {
        status: 200,
        headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
        },
    });
};