import type { APIRoute } from "astro";
import { sql } from "../../lib/db";
import { signOrderId } from "../../lib/tracking-token";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
    const form = await request.formData();
    const orderId = String(form.get("orderId") ?? "").replace(/\D/g, "").slice(0, 9);
    const email = String(form.get("email") ?? "").trim().toLowerCase();

    if (!orderId || !/^\S+@\S+\.\S+$/.test(email)) {
        return redirect("/seguimiento?error=1", 303);
    }

    // Mismo mensaje si el pedido no existe o el email no coincide, para no revelar datos.
    const [row] = (await sql`
    SELECT o.id
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    WHERE o.id = ${Number(orderId)}
      AND lower(c.email) = ${email}
      AND o.status <> 'draft'
  `) as { id: number }[];

    if (!row) {
        return redirect("/seguimiento?error=1", 303);
    }

    cookies.set("track_order", signOrderId(row.id), {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: import.meta.env.PROD,
        maxAge: 60 * 10,
    });

    return redirect("/seguimiento/resultado", 303);
};