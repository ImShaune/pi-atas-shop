import { defineMiddleware } from "astro:middleware";
import { createHash } from "node:crypto";

const PUBLIC = ["/admin/login", "/api/admin/login"];

function expectedToken(): string {
    return createHash("sha256").update(import.meta.env.ADMIN_PASSWORD ?? "").digest("hex");
}

export const onRequest = defineMiddleware(async (context, next) => {
    const path = context.url.pathname;
    const isProtected = path.startsWith("/admin") || path.startsWith("/api/admin");

    if (!isProtected || PUBLIC.includes(path)) return next();

    const token = context.cookies.get("admin")?.value;
    if (!import.meta.env.ADMIN_PASSWORD || token !== expectedToken()) {
        return context.redirect("/admin/login");
    }

    return next();
});