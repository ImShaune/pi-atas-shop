import type { ProductOption } from "../types/models";

// Clave: id de la opción como string. Valor: label elegido (select) o texto (text).
export type Selections = Record<string, string>;

export function calculatePrice(
    basePrice: number,
    options: ProductOption[],
    selections: Selections
): number {
    let total = basePrice;

    for (const option of options) {
        const value = selections[String(option.id)];
        if (!value) continue;

        if (option.kind === "text") {
            total += option.price_delta;
        } else {
            const choice = option.choices?.find((c) => c.label === value);
            if (choice) {
                total += option.price_delta + choice.price_delta;
            }
        }
    }

    return total;
}