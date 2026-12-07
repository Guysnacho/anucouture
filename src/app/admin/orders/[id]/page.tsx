import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Input } from "@/components/fields";
import { OrderSummary } from "@/components/order-summary";
import { requireAdmin } from "@/lib/access";
import { getOrder } from "@/lib/orders";
import { cancel, deliverOrder, dismissAttention, packOrder, shipOrder } from "../../actions";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const order = await getOrder((await params).id);
  if (!order) notFound();
  const open = order.status === "paid" || order.status === "packed";
  const address = [
    order.shipping_name,
    order.shipping_line1,
    order.shipping_line2,
    [order.shipping_city, order.shipping_state, order.shipping_postal_code].filter(Boolean).join(", "),
    order.shipping_country,
  ].filter(Boolean);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        {order.attention_note && (
          <div className="border border-red-400/40 p-4">
            <p className="mb-3 text-sm text-red-300">{order.attention_note}</p>
            <ActionForm action={dismissAttention.bind(null, order.id)} submit="Mark as checked" variant="quiet" />
          </div>
        )}
        <OrderSummary order={order} />
      </div>

      <div className="space-y-8 text-sm">
        <section>
          <h2 className="font-serif text-2xl text-gold-soft">Customer</h2>
          <p className="mt-2">{order.customer_name}</p>
          <p><a href={`mailto:${order.email}`} className="text-gold underline underline-offset-4">{order.email}</a></p>
          <p>{order.phone}</p>
          <address className="mt-3 text-muted not-italic">
            {address.map((line, i) => (
              <span key={i} className="block">{line}</span>
            ))}
          </address>
          {order.shipping_method && <p className="mt-2 text-muted">{order.shipping_method}</p>}
        </section>

        {order.status === "paid" && <ActionForm key="pack" action={packOrder.bind(null, order.id)} submit="Mark as packed" />}

        {(open || order.status === "shipped") && (
          <ActionForm
            key="ship"
            action={shipOrder.bind(null, order.id)}
            submit={order.status === "shipped" ? "Update tracking" : "Mark as shipped"}
            variant={order.status === "paid" ? "quiet" : "primary"}
            className="space-y-3"
          >
            <h2 className="font-serif text-2xl text-gold-soft">Shipping</h2>
            <Input label="Carrier" name="carrier" defaultValue={order.carrier ?? ""} />
            <Input label="Tracking number" name="trackingNumber" defaultValue={order.tracking_number ?? ""} />
            <Input label="Tracking link" name="trackingUrl" type="url" defaultValue={order.tracking_url ?? ""} />
          </ActionForm>
        )}

        {order.status === "shipped" && <ActionForm key="deliver" action={deliverOrder.bind(null, order.id)} submit="Mark as delivered" />}

        {open && (
          <div className="border-t border-white/10 pt-6">
            <p className="mb-3 text-muted">Cancelling puts the stock back. It does not refund: issue refunds in the Stripe dashboard.</p>
            <ActionForm action={cancel.bind(null, order.id)} submit="Cancel order" variant="danger" confirm={`Cancel ${order.order_number}?`} />
          </div>
        )}
      </div>
    </div>
  );
}
