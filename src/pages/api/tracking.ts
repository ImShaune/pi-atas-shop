import type { APIRoute } from "astro";
import { sql } from "../../lib/db";

export const prerender = false;

const STEPS = [
    { key: "confirmed", label: "Seña recibida" },
    { key: "in_production", label: "En producción" },
    { key: "ready", label: "Listo para retirar" },
    { key: "delivered", label: "Entregado" },
];

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

export const POST: APIRoute = async ({ request }) => {
    const body = await request.json().catch(() => ({} as Record<string, unknown>));
    const orderId = String(body.orderId ?? "").replace(/\D/g, "").slice(0, 9);
    const email = String(body.email ?? "").trim().toLowerCase();

    if (!orderId || !/^\S+@\S+\.\S+$/.test(email)) {
        return json({ ok: false, error: "Completá el número de pedido y el email." }, 400);
    }

    // Coincidencia exacta de pedido y email. Si no coincide, el mensaje es el mismo
    // para no revelar si un pedido existe.
    const [row] = (await sql`
    SELECT o.id, o.status, o.estimated_ready_date
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    WHERE o.id = ${Number(orderId)}
      AND lower(c.email) = ${email}
      AND o.status <> 'draft'
  `) as { id: number; status: string; estimated_ready_date: string | null }[];

    if (!row) {
        return json({ ok: false, error: "No encontramos un pedido con esos datos." }, 404);
    }

    return json({
        ok: true,
        order: {
            id: row.id,
            status: row.status,
            estimatedReadyDate: row.estimated_ready_date
                ? String(row.estimated_ready_date).slice(0, 10)
                : null,
            steps: STEPS,
        },
    });
};