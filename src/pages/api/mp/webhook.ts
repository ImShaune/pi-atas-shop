import type { APIRoute } from "astro";
import { sql } from "../../../lib/db";
import { getPayment, getMerchantOrder } from "../../../lib/mercadopago";
import { verifyMercadoPagoSignature } from "../../../lib/webhook-signature";

export const prerender = false;

async function registerApprovedPayment(paymentId: string) {
  const payment = await getPayment(paymentId);
  const orderId = Number(payment.external_reference);
  if (!orderId) return;

  const paidAt = payment.status === "approved" ? new Date() : null;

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
}

export const POST: APIRoute = async ({ request, url }) => {
  const body = await request.json().catch(() => ({} as any));

  const topic = url.searchParams.get("topic") ?? body.topic ?? body.type;
  const id =
    url.searchParams.get("data.id") ??
    url.searchParams.get("id") ??
    body.data?.id ??
    body.id;

  // Verificamos la firma antes de tocar la base o consultar nada.
  const valid = verifyMercadoPagoSignature({
    signatureHeader: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId: id ? String(id) : null,
    secret: import.meta.env.MP_WEBHOOK_SECRET,
  });
  if (!valid) {
    console.warn("Webhook de Mercado Pago rechazado: firma inválida");
    return new Response("firma inválida", { status: 401 });
  }

  if (!id) return new Response("sin id", { status: 200 });

  try {
    if (topic === "merchant_order") {
      const order = await getMerchantOrder(String(id));
      for (const p of order.payments ?? []) {
        await registerApprovedPayment(String(p.id));
      }
    } else if (topic === "payment") {
      await registerApprovedPayment(String(id));
    }
  } catch (err) {
    console.error("Error procesando webhook de Mercado Pago:", err);
    return new Response("error", { status: 500 });
  }

  return new Response("ok", { status: 200 });
};