import type { APIRoute } from "astro";
import { getDraftByToken, removeItem } from "../../../../lib/cart";

export const DELETE: APIRoute = async ({ params, cookies }) => {
    const draft = await getDraftByToken(cookies.get("cart")?.value);
    if (!draft) {
        return new Response(JSON.stringify({ ok: false, error: "Carrito vacío" }), { status: 404 });
    }

    await removeItem(draft.id, Number(params.id));
    return new Response(JSON.stringify({ ok: true }), {
        headers: { "Content-Type": "application/json" },
    });
};