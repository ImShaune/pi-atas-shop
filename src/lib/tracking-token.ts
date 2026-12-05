import { createHmac, timingSafeEqual } from "node:crypto";

function secret(): string {
    return import.meta.env.ADMIN_PASSWORD ?? "";
}

export function signOrderId(id: number): string {
    const key = secret();
    if (!key) throw new Error("Falta ADMIN_PASSWORD");
    const sig = createHmac("sha256", key).update(`track:${id}`).digest("hex");
    return `${id}.${sig}`;
}

export function readOrderId(token: string | undefined): number | null {
    const key = secret();
    if (!token || !key) return null;

    const [idPart, sig] = token.split(".");
    const id = Number(idPart);
    if (!id || !sig) return null;

    const expected = createHmac("sha256", key).update(`track:${id}`).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}