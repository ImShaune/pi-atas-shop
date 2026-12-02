import type { APIRoute } from "astro";
import { getOrCreateDraft, addItem } from "../../../lib/cart";

export const POST: APIRoute = async ({ request, cookies }) => {
    const body = await request.json();

    try {
        const draft = await getOrCreateDraft(cookies.get("cart")?.value);
        await addItem(draft.id, Number(body.productId), body.selections ?? {});

        cookies.set("cart", draft.token, {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 30,
        });

        return new Response(JSON.stringify({ ok: true }), {
            status: 201,
            headers: { "Content-Type": "application/json" },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Error";
        return new Response(JSON.stringify({ ok: false, error: message }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
        });
    }
};