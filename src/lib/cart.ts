import { sql } from "./db";
import { calculatePrice, type Selections } from "./pricing";
import type { ProductOption } from "../types/models";

export async function getOrCreateDraft(token: string | undefined) {
  if (token) {
    const [existing] = await sql`
      SELECT id FROM orders WHERE cart_token = ${token} AND status = 'draft'
    `;
    if (existing) return { id: existing.id as number, token };
  }

  const newToken = crypto.randomUUID();
  const [created] = await sql`
    INSERT INTO orders (cart_token) VALUES (${newToken}) RETURNING id
  `;
  return { id: created.id as number, token: newToken };
}

export async function getDraftByToken(token: string | undefined) {
  if (!token) return null;
  const [order] = await sql`
    SELECT id FROM orders WHERE cart_token = ${token} AND status = 'draft'
  `;
  return order ? { id: order.id as number } : null;
}

export async function addItem(orderId: number, productId: number, selections: Selections) {
  const [product] = await sql`
    SELECT id, base_price FROM products WHERE id = ${productId} AND active = true
  `;
  if (!product) throw new Error("Producto no disponible");

  const rows = await sql`
    SELECT id, product_id, name, kind, price_delta, choices
    FROM product_options WHERE product_id = ${productId}
  `;

  // Neon devuelve NUMERIC como string: lo convertimos antes de calcular.
  const options = rows.map((o) => ({
    ...o,
    price_delta: Number(o.price_delta),
  })) as ProductOption[];

  // Validamos cada selección contra las opciones reales del producto.
  for (const option of options) {
    const value = selections[String(option.id)];
    if (!value) continue;

    if (option.kind === "select") {
      if (!option.choices?.some((c) => c.label === value)) {
        throw new Error(`Opción inválida: ${option.name}`);
      }
    } else if (option.kind === "multiselect") {
      const picked = value.split(",").map((s) => s.trim()).filter(Boolean);
      const valid = picked.every((p) => option.choices?.some((c) => c.label === p));
      if (!valid) throw new Error(`Opción inválida: ${option.name}`);
    } else if (option.kind === "text" || option.kind === "textarea") {
      const max = option.kind === "textarea" ? 300 : 30;
      if (value.length > max) throw new Error(`${option.name}: máximo ${max} caracteres`);
    }
  }

  const unitPrice = calculatePrice(Number(product.base_price), options, selections);

  await sql`
    INSERT INTO order_items (order_id, product_id, unit_price, quantity, options)
    VALUES (${orderId}, ${productId}, ${unitPrice}, 1, ${JSON.stringify(selections)}::jsonb)
  `;

  await recalcTotal(orderId);
}

export async function listItems(orderId: number) {
  const rows = await sql`
    SELECT oi.id, p.name, oi.unit_price, oi.options
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ${orderId}
    ORDER BY oi.id
  `;
  return rows.map((r) => ({
    id: r.id as number,
    name: r.name as string,
    unit_price: Number(r.unit_price),
    // Según cómo se guardó el JSON, puede llegar como texto: lo normalizamos.
    options: (typeof r.options === "string" ? JSON.parse(r.options) : r.options) as Record<string, string>,
  }));
}

export async function recalcTotal(orderId: number) {
  await sql`
    UPDATE orders
    SET total = (SELECT COALESCE(SUM(unit_price * quantity), 0) FROM order_items WHERE order_id = ${orderId})
    WHERE id = ${orderId}
  `;
}

export async function removeItem(orderId: number, itemId: number) {
  await sql`DELETE FROM order_items WHERE id = ${itemId} AND order_id = ${orderId}`;
  await recalcTotal(orderId);
}