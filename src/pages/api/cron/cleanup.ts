import type { APIRoute } from "astro";
import { deleteStaleDrafts } from "../../../lib/cleanup";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
    const secret = import.meta.env.CRON_SECRET;
    const auth = request.headers.get("authorization");

    if (!secret || auth !== `Bearer ${secret}`) {
        return new Response("No autorizado", { status: 401 });
    }

    const deleted = await deleteStaleDrafts(3);

    return new Response(JSON.stringify({ ok: true, deleted }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
};