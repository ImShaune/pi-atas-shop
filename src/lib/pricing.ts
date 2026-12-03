import type { ProductOption } from "../types/models";

// Clave: id de la opción como string.
// select: label elegido. multiselect: labels separados por coma. text/textarea: texto libre.
export type Selections = Record<string, string>;

export function splitMulti(value: string): string[] {
    return value.split(",").map((s) => s.trim()).filter(Boolean);
}

export function calculatePrice(
    basePrice: number,
    options: ProductOption[],
    selections: Selections
): number {
    let total = basePrice;

    for (const option of options) {
        const value = selections[String(option.id)];
        if (!value) continue;

        if (option.kind === "text" || option.kind === "textarea") {
            total += option.price_delta;
        } else if (option.kind === "select") {
            const choice = option.choices?.find((c) => c.label === value);
            if (choice) total += option.price_delta + choice.price_delta;
        } else if (option.kind === "multiselect") {
            const picked = splitMulti(value);
            const matches = option.choices?.filter((c) => picked.includes(c.label)) ?? [];
            if (matches.length > 0) {
                total += option.price_delta + matches.reduce((sum, c) => sum + c.price_delta, 0);
            }
        }
    }

    return total;
}