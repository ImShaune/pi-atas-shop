import type { APIRoute } from "astro";
import { sql } from "../../lib/db";
import { getDraftByToken, listItems } from "../../lib/cart";
import { createDepositPreference } from "../../lib/mercadopago";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;

    // Solo hacemos retiro en taller.
    const deliveryType = "pickup";

    const fail = (error: string, status = 400) =>
        new Response(JSON.stringify({ ok: false, error }), {
            status,
            headers: { "Content-Type": "application/json" },
        });

    if (!name) return fail("Falta el nombre");
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Email inválido");

    const draft = await getDraftByToken(cookies.get("cart")?.value);
    if (!draft) return fail("No hay carrito activo", 404);

    const items = await listItems(draft.id);
    if (items.length === 0) return fail("El carrito está vacío");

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
        status = 'pending_deposit',
        deposit_due = ROUND(total * 0.5, 2)
    WHERE id = ${draft.id}
    RETURNING id, total, deposit_due
  `;

    const deposit = Number(order.deposit_due);

    const preference = await createDepositPreference({
        orderId: order.id,
        amount: deposit,
        customerEmail: email,
    });

    cookies.delete("cart", { path: "/" });

    return new Response(
        JSON.stringify({ ok: true, orderId: order.id, paymentUrl: preference.initPoint }),
        { status: 200, headers: { "Content-Type": "application/json" } }
    );
};