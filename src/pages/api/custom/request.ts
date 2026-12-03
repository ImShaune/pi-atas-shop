import type { APIRoute } from "astro";
import { put } from "@vercel/blob";
import { sql } from "../../../lib/db";

export const prerender = false;

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export const POST: APIRoute = async ({ request }) => {
    const form = await request.formData();
    const category = String(form.get("category") ?? "").trim();
    const detail = String(form.get("detail") ?? "").trim();
    const file = form.get("image");

    const fail = (error: string, status = 400) =>
        new Response(JSON.stringify({ ok: false, error }), {
            status,
            headers: { "Content-Type": "application/json" },
        });

    if (!category) return fail("Falta la categoría");
    if (detail.length < 10 || detail.length > 600) return fail("El detalle tiene que tener entre 10 y 600 caracteres");

    let imageUrl: string | null = null;

    if (file instanceof File && file.size > 0) {
        if (!TYPES.includes(file.type)) return fail("La imagen tiene que ser JPG, PNG o WebP");
        if (file.size > MAX_BYTES) return fail("La imagen supera los 4 MB");

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const token =
            process.env.BLOB_READ_WRITE_TOKEN ?? import.meta.env.BLOB_READ_WRITE_TOKEN;

        const blob = await put(`custom/${Date.now()}-${safeName}`, file, {
            access: "public",
            token,
        });
        imageUrl = blob.url;
    }

    const [row] = await sql`
    INSERT INTO custom_requests (category, detail, image_url)
    VALUES (${category}, ${detail}, ${imageUrl})
    RETURNING id
  `;

    return new Response(JSON.stringify({ ok: true, id: row.id, imageUrl }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
};