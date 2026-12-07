import { formatMoney } from "@/lib/money";
import { isWebUrl, type OrderWithItems } from "@/lib/order-types";

const STEPS = ["paid", "packed", "shipped", "delivered"] as const;

/** What a customer sees about their order: progress, tracking and items. No address. */
export function OrderSummary({ order }: { order: OrderWithItems }) {
  const step = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const money = (minor: number) => formatMoney(minor, order.currency);

  return (
    <div className="border border-white/10 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-3xl text-gold-soft">{order.order_number}</h2>
        {order.livemode === 0 && <p className="text-xs tracking-widest text-muted uppercase">Test order</p>}
      </div>

      {step === -1 ? (
        <p className="mt-4 text-sm text-foreground/80">This order has been {order.status}.</p>
      ) : (
        <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Order progress">
          {STEPS.map((name, i) => (
            <li
              key={name}
              aria-current={i === step ? "step" : undefined}
              className={`border-t-2 pt-2 text-xs tracking-widest uppercase ${i <= step ? "border-gold text-gold-soft" : "border-white/15 text-muted"}`}
            >
              {name}
            </li>
          ))}
        </ol>
      )}

      {(order.carrier || order.tracking_number) && (
        <p className="mt-4 text-sm text-foreground/80">
          {[order.carrier, order.tracking_number].filter(Boolean).join(" · ")}
        </p>
      )}
      {order.tracking_url && isWebUrl(order.tracking_url) && (
        <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-gold underline underline-offset-4">
          Track your parcel
        </a>
      )}

      <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
            <span>
              {item.product_name}
              <span className="text-muted">
                {" "}
                {[item.size, item.color].filter(Boolean).join(" · ")} × {item.quantity}
              </span>
            </span>
            <span>{money(item.line_total_minor)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1 text-sm">
        {order.discount_minor > 0 && <Row term="Discount" value={`-${money(order.discount_minor)}`} />}
        {order.shipping_minor > 0 && <Row term="Shipping" value={money(order.shipping_minor)} />}
        <Row term="Total" value={money(order.total_minor)} />
        {order.refunded_minor > 0 && <Row term="Refunded" value={money(order.refunded_minor)} />}
      </dl>
    </div>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{term}</dt>
      <dd>{value}</dd>
    </div>
  );
}
