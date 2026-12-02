import { MercadoPagoConfig, Preference, Payment, MerchantOrder } from "mercadopago";

const accessToken = import.meta.env.MP_ACCESS_TOKEN;
const siteUrl = import.meta.env.PUBLIC_SITE_URL;

if (!accessToken) throw new Error("Falta MP_ACCESS_TOKEN");
if (!siteUrl) throw new Error("Falta PUBLIC_SITE_URL");

const client = new MercadoPagoConfig({ accessToken });

export async function createDepositPreference(params: {
    orderId: number;
    amount: number;
    customerEmail: string;
}) {
    const returnUrl = `${siteUrl}/gracias?pedido=${params.orderId}`;

    const preference = await new Preference(client).create({
        body: {
            items: [
                {
                    id: `order-${params.orderId}`,
                    title: `Seña pedido #${params.orderId} - Piñatas a pedido`,
                    quantity: 1,
                    unit_price: params.amount,
                    currency_id: "ARS",
                },
            ],
            payer: { email: params.customerEmail },
            external_reference: String(params.orderId),
            notification_url: `${siteUrl}/api/mp/webhook`,
            back_urls: {
                success: returnUrl,
                failure: returnUrl,
                pending: returnUrl,
            },
            auto_return: "approved",
        },
    });

    return {
        id: preference.id as string,
        initPoint: preference.init_point as string,
    };
}

export async function getPayment(paymentId: string) {
    return new Payment(client).get({ id: paymentId });
}

export async function getMerchantOrder(merchantOrderId: string) {
    return new MerchantOrder(client).get({ merchantOrderId });
}