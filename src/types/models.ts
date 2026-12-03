export type OrderStatus =
    | "draft"
    | "pending_deposit"
    | "confirmed"
    | "in_production"
    | "ready"
    | "delivered"
    | "cancelled";

export type DeliveryType = "pickup" | "shipping";

export interface Product {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    category: string;
    base_price: number;
    lead_time_days: number;
    active: boolean;
}

export interface Order {
    id: number;
    customer_id: number | null;
    status: OrderStatus;
    delivery_type: DeliveryType | null;
    total: number;
    deposit_due: number;
    estimated_ready_date: string | null;
    created_at: string;
}


export interface OptionChoice {
    label: string;
    price_delta: number;
}

export type ProductOptionKind = "select" | "multiselect" | "text" | "textarea";

export interface OptionChoice {
    label: string;
    price_delta: number;
}

export interface ProductOption {
    id: number;
    product_id: number;
    name: string;
    kind: ProductOptionKind;
    price_delta: number;
    choices: OptionChoice[] | null;
}