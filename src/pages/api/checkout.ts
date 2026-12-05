import type { APIRoute } from "astro";
import { sql } from "../../lib/db";
import { getDraftByToken, listItems } from "../../lib/cart";
import { createDepositPreference } from "../../lib/mercadopago";
import { round2, surchargeAmount, todayAR, validatePickupDate } from "../../lib/delivery";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;
    const pickupDate = String(body.pickupDate ?? "");

    // Solo hacemos retiro en taller.
    const deliveryType = "pickup";

    const fail = (error: string, status = 400) =>
        new Response(JSON.stringify({ ok: false, error }), {
            status,
            headers: { "Content-Type": "application/json" },
        });

    if (!name) return fail("Falta el nombre");
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Email inválido");

    const dateCheck = validatePickupDate(pickupDate, todayAR());
    if (!dateCheck.ok) return fail(dateCheck.error);

    const draft = await getDraftByToken(cookies.get("cart")?.value);
    if (!draft) return fail("No hay carrito activo", 404);

    const items = await listItems(draft.id);
    if (items.length === 0) return fail("El carrito está vacío");

    const subtotal = items.reduce((sum, i) => sum + i.unit_price, 0);
    const surcharge = dateCheck.rush ? surchargeAmount(subtotal, dateCheck.surchargePercent) : 0;
    const total = round2(subtotal + surcharge);
    const deposit = Math.round(total * 0.5);

    // Si el cliente ya existe, actualizamos su nombre y teléfono.
    const [customer] = await sql`
    INSERT INTO customers (name, email, phone)
    VALUES (${name}, ${email}, ${phone})
    ON CONFLICT (email)
    DO UPDATE SET
      name = EXCLUDED.name,
      phone = COALESCE(EXCLUDED.phone, customers.phone)
    RETURNING id
  `;

    const [order] = await sql`
    UPDATE orders
    SET customer_id = ${customer.id},
        delivery_type = ${deliveryType},
        pickup_date = ${pickupDate}::date,
        surcharge = ${surcharge},
        total = ${total},
        deposit_due = ${deposit},
        status = 'pending_deposit'
    WHERE id = ${draft.id}
    RETURNING id, deposit_due
  `;

    const preference = await createDepositPreference({
        orderId: order.id,
        amount: Number(order.deposit_due),
        customerEmail: email,
    });

    cookies.delete("cart", { path: "/" });

    return new Response(
        JSON.stringify({ ok: true, orderId: order.id, paymentUrl: preference.initPoint }),
        { status: 200, headers: { "Content-Type": "application/json" } }
    );
};