import { useMemo, useState } from "react";
import { calculatePrice, type Selections } from "../lib/pricing";
import type { ProductOption } from "../types/models";

interface Props {
    productId: number;
    basePrice: number;
    options: ProductOption[];
}

export default function Configurator({ productId, basePrice, options }: Props) {
    const [selections, setSelections] = useState<Selections>({});
    const [adding, setAdding] = useState(false);

    const total = useMemo(
        () => calculatePrice(basePrice, options, selections),
        [basePrice, options, selections]
    );

    function update(optionId: number, value: string) {
        setSelections((prev) => ({ ...prev, [String(optionId)]: value }));
    }

    async function addToCart() {
        setAdding(true);
        try {
            const res = await fetch("/api/cart/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, selections }),
            });
            const data = await res.json();
            alert(res.ok ? "Agregado al carrito" : data.error);
        } finally {
            setAdding(false);
        }
    }

    return (
        <div>
            {options.map((option) => (
                <label key={option.id} style={{ display: "block", marginBottom: 12 }}>
                    <span>{option.name}</span>
                    {option.kind === "select" ? (
                        <select
                            value={selections[String(option.id)] ?? ""}
                            onChange={(e) => update(option.id, e.target.value)}
                        >
                            <option value="">Elegí una opción</option>
                            {option.choices?.map((c) => (
                                <option key={c.label} value={c.label}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <input
                            type="text"
                            maxLength={30}
                            value={selections[String(option.id)] ?? ""}
                            onChange={(e) => update(option.id, e.target.value)}
                        />
                    )}
                </label>
            ))}

            <p>
                <strong>Total: ${total.toLocaleString("es-AR")}</strong>
            </p>

            <button type="button" onClick={addToCart} disabled={adding}>
                {adding ? "Agregando..." : "Agregar al carrito"}
            </button>
        </div>
    );
}