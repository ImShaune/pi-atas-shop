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
    const [message, setMessage] = useState<string | null>(null);

    const total = useMemo(
        () => calculatePrice(basePrice, options, selections),
        [basePrice, options, selections]
    );

    function update(optionId: number, value: string) {
        setSelections((prev) => ({ ...prev, [String(optionId)]: value }));
    }

    async function addToCart() {
        setAdding(true);
        setMessage(null);
        try {
            const res = await fetch("/api/cart/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, selections }),
            });
            const data = await res.json();

            if (res.ok) {
                window.dispatchEvent(new Event("cart:updated"));
                setMessage("Agregado al carrito ✓");
            } else {
                setMessage(data.error);
            }
        } catch {
            setMessage("No pudimos agregarlo. Probá de nuevo.");
        } finally {
            setAdding(false);
        }
    }

    return (
        <div className="configurator">
            {options.map((option) => (
                <label key={option.id} className="field">
                    <span className="field-label">{option.name}</span>
                    {option.kind === "select" ? (
                        <select
                            className="field-control"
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
                            className="field-control"
                            type="text"
                            maxLength={30}
                            placeholder="Escribí el texto"
                            value={selections[String(option.id)] ?? ""}
                            onChange={(e) => update(option.id, e.target.value)}
                        />
                    )}
                </label>
            ))}

            <div className="total-row">
                <span>Total</span>
                <strong>${total.toLocaleString("es-AR")}</strong>
            </div>

            <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={addToCart}
                disabled={adding}
            >
                {adding ? "Agregando..." : "Agregar al carrito"}
            </button>

            {message && <p className="form-message" role="status">{message}</p>}
        </div>
    );
}