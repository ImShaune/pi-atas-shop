import { useMemo, useState } from "react";
import { calculatePrice, splitMulti, type Selections } from "../lib/pricing";
import type { ProductOption } from "../types/models";

interface Props {
    productId: number;
    basePrice: number;
    options: ProductOption[];
}

function toggleMulti(current: string | undefined, label: string): string {
    const list = splitMulti(current ?? "");
    const next = list.includes(label) ? list.filter((l) => l !== label) : [...list, label];
    return next.join(",");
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
            {options.map((option) => {
                const key = String(option.id);
                const value = selections[key] ?? "";

                if (option.kind === "select") {
                    return (
                        <label key={option.id} className="field">
                            <span className="field-label">{option.name}</span>
                            <select className="field-control" value={value} onChange={(e) => update(option.id, e.target.value)}>
                                <option value="">Elegí una opción</option>
                                {option.choices?.map((c) => (
                                    <option key={c.label} value={c.label}>{c.label}</option>
                                ))}
                            </select>
                        </label>
                    );
                }

                if (option.kind === "multiselect") {
                    const picked = splitMulti(value);
                    return (
                        <fieldset key={option.id} className="check-group">
                            <legend className="field-label">{option.name}</legend>
                            {option.choices?.map((c) => (
                                <label key={c.label} className="check-item">
                                    <input
                                        type="checkbox"
                                        checked={picked.includes(c.label)}
                                        onChange={() => update(option.id, toggleMulti(value, c.label))}
                                    />
                                    <span>{c.label}</span>
                                </label>
                            ))}
                        </fieldset>
                    );
                }

                if (option.kind === "textarea") {
                    return (
                        <label key={option.id} className="field">
                            <span className="field-label">{option.name}</span>
                            <textarea
                                className="field-control"
                                rows={4}
                                maxLength={300}
                                placeholder="Ej: colores preferidos, temática, detalles del diseño..."
                                value={value}
                                onChange={(e) => update(option.id, e.target.value)}
                            />
                            <span className="char-count">{value.length}/300</span>
                        </label>
                    );
                }

                return (
                    <label key={option.id} className="field">
                        <span className="field-label">{option.name}</span>
                        <input
                            className="field-control"
                            type="text"
                            maxLength={30}
                            placeholder="Escribí el texto"
                            value={value}
                            onChange={(e) => update(option.id, e.target.value)}
                        />
                    </label>
                );
            })}

            <div className="total-row">
                <span>Total</span>
                <strong>${total.toLocaleString("es-AR")}</strong>
            </div>

            <button type="button" className="btn btn-primary btn-block" onClick={addToCart} disabled={adding}>
                {adding ? "Agregando..." : "Agregar al carrito"}
            </button>

            {message && <p className="form-message" role="status">{message}</p>}
        </div>
    );
}