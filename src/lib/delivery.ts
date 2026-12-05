// Reglas de fecha de retiro. Cambiá los valores acá y se aplican en el carrito y en el servidor.
export const MIN_LEAD_DAYS = 7;
export const RUSH_SURCHARGE_PERCENT = 20; // Confirmar con el dueño.

const TZ = "America/Argentina/Buenos_Aires";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function todayAR(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: TZ,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

export function addDays(iso: string, days: number): string {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

export const firstAllowedDate = (today: string) => addDays(today, 1);
export const standardMinDate = (today: string) => addDays(today, MIN_LEAD_DAYS);

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const surchargeAmount = (subtotal: number, percent: number) =>
    round2((subtotal * percent) / 100);

export function validatePickupDate(
    date: string,
    today: string
): { ok: true; rush: boolean; surchargePercent: number } | { ok: false; error: string } {
    if (!ISO_DATE.test(date)) {
        return { ok: false, error: "Elegí el día de retiro." };
    }
    if (date < firstAllowedDate(today)) {
        return { ok: false, error: "El día de retiro tiene que ser a partir de mañana." };
    }
    const rush = date < standardMinDate(today);
    return { ok: true, rush, surchargePercent: rush ? RUSH_SURCHARGE_PERCENT : 0 };
}