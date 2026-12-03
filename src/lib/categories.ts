export interface Category {
    slug: string;
    name: string;
    description: string;
    priceFrom?: boolean;
    priceNote?: string;
}

export const CATEGORIES: Category[] = [
    { slug: "tubo", name: "Piñatas Tubo", description: "Clásicas y divertidas, en formato tubo." },
    { slug: "bombo", name: "Piñatas Bombo", description: "Redondas y llenas de color." },
    { slug: "numero", name: "Piñatas Número", description: "Con forma de número, con o sin flores.", priceFrom: true },
    {
        slug: "personalizadas",
        name: "Piñatas personalizadas",
        description: "La temática que vos elijas, hecha a medida.",
        priceNote: "Desde $20.000. Te pasamos el precio según tu pedido.",
    },
    { slug: "centros-de-mesa", name: "Centros de mesa", description: "Para decorar la mesa de tu fiesta." },
    { slug: "toppers", name: "Toppers", description: "Para coronar la torta o el postre." },
];

export function getCategory(slug: string): Category | null {
    return CATEGORIES.find((c) => c.slug === slug) ?? null;
}