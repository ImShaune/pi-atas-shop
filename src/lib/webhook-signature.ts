import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyMercadoPagoSignature(params: {
    signatureHeader: string | null;
    requestId: string | null;
    dataId: string | null;
    secret: string | undefined;
}): boolean {
    const { signatureHeader, requestId, dataId, secret } = params;
    if (!signatureHeader || !requestId || !dataId || !secret) return false;

    const parts = Object.fromEntries(
        signatureHeader.split(",").map((p) => p.trim().split("=") as [string, string])
    );
    const ts = parts.ts;
    const received = parts.v1;
    if (!ts || !received) return false;

    // Si el id es alfanumérico, Mercado Pago lo firma en minúsculas.
    const normalizedId = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
    const manifest = `id:${normalizedId};request-id:${requestId};ts:${ts};`;
    const expected = createHmac("sha256", secret).update(manifest).digest("hex");

    const a = Buffer.from(expected);
    const b = Buffer.from(received);

    return a.length === b.length && timingSafeEqual(a, b);
}