import type { APIRoute } from "astro";
import { sql } from "../../lib/db";
import { getDraftByToken, listItems } from "../../lib/cart";

export const POST: APIRoute = async ({ request, cookies }) => {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;
    const deliveryType = body.deliveryType;

    const fail = (error: string, status = 400) =>
        new Response(JSON.stringify({ ok: false, error }), {
            status,
            headers: { "Content-Type": "application/json" },
        });

    if (!name) return fail("Falta el nombre");
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Email inválido");
    if (deliveryType !== "pickup" && deliveryType !== "shipping") return fail("Elegí una forma de entrega");

    const draft = await getDraftByToken(cookies.get("cart")?.value);
    if (!draft) return fail("No hay carrito activo", 404);

    const items = await listItems(draft.id);
    if (items.length === 0) return fail("El carrito está vacío");

    // Buscamos el cliente por email; si no existe, lo creamos.
    let [customer] = await sql`SELECT id FROM customers WHERE email = ${email}`;
    if (!customer) {
        [customer] = await sql`
      INSERT INTO customers (name, email, phone) VALUES (${name}, ${email}, ${phone}) RETURNING id
    `;
    }

    // El total y la seña se calculan en SQL, a partir de las líneas guardadas.
    const [order] = await sql`
    UPDATE orders
    SET customer_id = ${customer.id},
        delivery_type = ${deliveryType},
        status = 'pending_deposit',
        deposit_due = ROUND(total * 0.5, 2)
    WHERE id = ${draft.id}
    RETURNING id, total, deposit_due
  `;

    // El carrito ya no es un borrador: liberamos la cookie para que la próxima compra empiece de cero.
    cookies.delete("cart", { path: "/" });

    return new Response(
        JSON.stringify({ ok: true, orderId: order.id, deposit: Number(order.deposit_due) }),
        { status: 200, headers: { "Content-Type": "application/json" } }
    );
};