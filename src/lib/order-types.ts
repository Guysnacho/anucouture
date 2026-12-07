export const ORDER_STATUSES = ["paid", "packed", "shipped", "delivered", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  id: string;
  order_number: string;
  status: OrderStatus;
  email: string;
  customer_name: string | null;
  phone: string | null;
  shipping_name: string | null;
  shipping_line1: string | null;
  shipping_line2: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_postal_code: string | null;
  shipping_country: string | null;
  shipping_method: string | null;
  currency: string;
  subtotal_minor: number;
  shipping_minor: number;
  discount_minor: number;
  total_minor: number;
  refunded_minor: number;
  promo_code: string | null;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  attention_note: string | null;
  livemode: number;
  paid_at: string;
  packed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
}

export interface OrderItem {
  id: string;
  product_name: string;
  sku: string;
  size: string;
  color: string;
  unit_price_minor: number;
  quantity: number;
  line_total_minor: number;
}

export type OrderWithItems = Order & { items: OrderItem[] };

/** Only ordinary web links are ever shown to a customer. */
export const isWebUrl = (value: string) => URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);
