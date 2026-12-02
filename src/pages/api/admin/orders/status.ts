import type { APIRoute } from "astro";
import { sql } from "../../../../lib/db";

export const prerender = false;

const ALLOWED = ["confirmed", "in_production", "ready", "delivered", "cancelled"];

export const POST: APIRoute = async ({ request, redirect }) => {
    const form = await request.formData();
    const id = Number(form.get("id"));
    const status = String(form.get("status"));

    if (!id || !ALLOWED.includes(status)) {
        return new Response("Datos inválidos", { status: 400 });
    }

    // Nunca tocamos borradores ni pedidos que todavía no pagaron la seña.
    await sql`
    UPDATE orders SET status = ${status}
    WHERE id = ${id} AND status NOT IN ('draft', 'pending_deposit')
  `;

    return redirect("/admin");
};