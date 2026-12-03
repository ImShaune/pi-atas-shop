type Kind = "confirmed" | "ready";

interface MessageData {
    id: number;
    name: string;
    total: number;
    deposit: number;
}

// Convierte "11 1234-5678" o "011 15 1234-5678" en "5491112345678"
export function normalizePhone(raw: string | null | undefined): string | null {
    if (!raw) return null;
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = digits.slice(1);
    if (digits.startsWith("54")) return digits;
    return `549${digits}`;
}

export function buildWhatsAppMessage(kind: Kind, d: MessageData): string {
    const fmt = (n: number) => `$${n.toLocaleString("es-AR")}`;
    const firstName = d.name.split(" ")[0] || "";
    const balance = d.total - d.deposit;

    if (kind === "confirmed") {
        return `¡Hola ${firstName}! Recibimos tu seña de ${fmt(d.deposit)} para el pedido #${d.id}. Ya lo tenemos en la lista de producción. Te avisamos por acá cuando esté listo para retirar. ¡Gracias por elegirnos! 🎉`;
    }

    return `¡Hola ${firstName}! Tu piñata del pedido #${d.id} ya está lista para retirar en el taller. El saldo a abonar al retirarla es de ${fmt(balance)}. Cualquier consulta, respondé este mensaje. ¡Gracias! 🎉`;
}

export function buildWaLink(phone: string | null, kind: Kind, d: MessageData): string | null {
    const normalized = normalizePhone(phone);
    if (!normalized) return null;
    const text = encodeURIComponent(buildWhatsAppMessage(kind, d));
    return `https://api.whatsapp.com/send?phone=${normalized}&text=${text}`;
}