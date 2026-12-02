import type { APIRoute } from "astro";
import { sql } from "../../../lib/db";
import { getPayment } from "../../../lib/mercadopago";

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
    // Mercado Pago avisa con un evento de tipo "payment" y el id del pago.
    const body = await request.json().catch(() => ({}));
    const paymentId = body?.data?.id ?? url.searchParams.get("data.id");

    if (body?.type !== "payment" && !paymentId) {
        return new Response("ignorado", { status: 200 });
    }
    if (!paymentId) return new Response("sin id", { status: 400 });

    // No confiamos en el aviso: consultamos el pago directamente a Mercado Pago.
    const payment = await getPayment(String(paymentId));
    const orderId = Number(payment.external_reference);
    if (!orderId) return new Response("sin pedido", { status: 200 });

    const paidAt = payment.status === "approved" ? new Date() : null;

    // Upsert: si Mercado Pago reintenta el aviso, no se duplica el pago.
    await sql`
    INSERT INTO payments (order_id, kind, amount, mp_payment_id, status, paid_at)
    VALUES (${orderId}, 'deposit', ${payment.transaction_amount}, ${String(payment.id)}, ${payment.status ?? "unknown"}, ${paidAt})
    ON CONFLICT (mp_payment_id)
    DO UPDATE SET status = EXCLUDED.status, paid_at = EXCLUDED.paid_at
  `;

    if (payment.status === "approved") {
        await sql`
      UPDATE orders SET status = 'confirmed'
      WHERE id = ${orderId} AND status = 'pending_deposit'
    `;
    }

    return new Response("ok", { status: 200 });
};