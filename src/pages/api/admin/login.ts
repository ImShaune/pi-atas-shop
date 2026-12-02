import type { APIRoute } from "astro";
import { createHash, timingSafeEqual } from "node:crypto";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
    const form = await request.formData();
    const password = String(form.get("password") ?? "");
    const real = import.meta.env.ADMIN_PASSWORD;

    if (!real) return new Response("ADMIN_PASSWORD no configurada", { status: 500 });

    const a = Buffer.from(password);
    const b = Buffer.from(real);
    const ok = a.length === b.length && timingSafeEqual(a, b);

    if (!ok) return redirect("/admin/login?error=1");

    cookies.set("admin", createHash("sha256").update(real).digest("hex"), {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: import.meta.env.PROD,
        maxAge: 60 * 60 * 12,
    });

    return redirect("/admin");
};