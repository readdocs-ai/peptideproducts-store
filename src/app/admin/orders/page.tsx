import { orderLineTotalGBP } from "@/lib/catalogue-pricing";
import Link from "next/link";

export const dynamic = "force-dynamic";
import { getOrderForAdminSearch, isKvConfigured, listOrders } from "@/lib/orders";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PaymentMethodBadge } from "@/components/admin/PaymentMethodBadge";
import { OrderStatusControls } from "@/components/admin/OrderStatusControls";
import { AdminOrderAlerts } from "@/components/admin/AdminOrderAlerts";
import { getCheckoutProtectionSummary } from "@/lib/checkout-protection";
import { CheckoutProtectionPanel } from "@/components/admin/CheckoutProtectionPanel";
import { CustomerReviewFlagControls } from "@/components/admin/CustomerReviewFlagControls";
import {
  getFlagMatchesForOrder,
  listCustomerReviewFlags,
  previousOrderCount,
} from "@/lib/customer-review";

function formatDate(value: string | number) {
  const date = new Date(value);
  return date.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/London",
  });
}

function formatGBP(value: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(value);
}

function normaliseSearch(value?: string) {
  return (value || "").trim();
}

function orderMatchesSearch(
  order: Awaited<ReturnType<typeof listOrders>>[number],
  query: string,
) {
  const q = query.toLowerCase();

  if (!q) return true;

  const searchable = [
    order.id,
    order.name,
    order.email,
    order.phone,
    order.status,
    order.paymentMethod,
    order.trackingNumber || "",
    order.royalMailOrderIdentifier?.toString() || "",
    order.royalMailStatus || "",
    order.stripeSessionId || "",
    order.shippingAddress?.name || "",
    order.shippingAddress?.line1 || "",
    order.shippingAddress?.line2 || "",
    order.shippingAddress?.city || "",
    order.shippingAddress?.state || "",
    order.shippingAddress?.postalCode || "",
    order.shippingAddress?.country || "",
    ...order.items.map((item) => `${item.name} ${item.id}`),
  ];

  return searchable.some((value) => value.toLowerCase().includes(q));
}

function formatCountry(code: string) {
  const countries: Record<string, string> = {
    GB: "United Kingdom",
    US: "United States",
    CA: "Canada",
    AU: "Australia",
    NZ: "New Zealand",
    IE: "Ireland",
    DE: "Germany",
    FR: "France",
    ES: "Spain",
    IT: "Italy",
    NL: "Netherlands",
    BE: "Belgium",
    SE: "Sweden",
    NO: "Norway",
    DK: "Denmark",
    CH: "Switzerland",
    AT: "Austria",
    PT: "Portugal",
    SA: "Saudi Arabia",
    AE: "United Arab Emirates",
  };

  return countries[code] || code || "—";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: Promise<{ limit?: string; q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const limit = Math.max(100, Math.min(5000, Number(params?.limit || 100)));
  const searchQuery = normaliseSearch(params?.q);
  const statusFilter = normaliseSearch(params?.status).toLowerCase();
  const checkoutProtection = await getCheckoutProtectionSummary(50);
  const exactOrderLookup =
    isKvConfigured() && /^pp-\d{6}-[a-z0-9]+$/i.test(searchQuery)
      ? await getOrderForAdminSearch(searchQuery)
      : null;

  const customerHistoryOrders = isKvConfigured() ? await listOrders(5000) : [];
  const allOrders = searchQuery
    ? customerHistoryOrders
    : customerHistoryOrders.slice(0, limit);
  const customerReviewFlags = isKvConfigured() ? await listCustomerReviewFlags(1000) : [];

  const indexedMatches = searchQuery
    ? allOrders.filter((order) => orderMatchesSearch(order, searchQuery))
    : allOrders;

  const searchedOrders = exactOrderLookup
    ? [
        exactOrderLookup,
        ...indexedMatches.filter((order) => order.id !== exactOrderLookup.id),
      ]
    : indexedMatches;
  const orders = statusFilter
    ? statusFilter === "all"
      ? searchedOrders
      : searchedOrders.filter((order) => {
          if (statusFilter === "awaiting-dispatch") {
            return order.status === "paid" && !order.trackingNumber;
          }
          if (statusFilter === "ready-to-ship") {
            return order.status === "paid" && Boolean(order.trackingNumber);
          }
          return order.status === statusFilter;
        })
    : searchQuery
      ? searchedOrders
      : searchedOrders.filter(
          (order) => !(order.status === "pending" && order.paymentMethod === "card"),
        );

  const dashboardOrders = searchQuery ? searchedOrders : allOrders;
  const awaitingDispatch = dashboardOrders.filter(
    (order) => order.status === "paid" && !order.trackingNumber,
  ).length;
  const readyToShip = dashboardOrders.filter(
    (order) => order.status === "paid" && Boolean(order.trackingNumber),
  ).length;
  const shippedCount = dashboardOrders.filter((order) => order.status === "shipped").length;
  const paidRevenue = dashboardOrders
    .filter((order) => order.status === "paid" || order.status === "shipped")
    .reduce((sum, order) => sum + order.total, 0);
  const latestOrderId = allOrders[0]?.id || "";
  const nextLimit = Math.min(5000, limit + 100);
  const previousOrderCounts = new Map(
    orders.map((order) => [order.id, previousOrderCount(order, customerHistoryOrders)]),
  );
  const reviewFlagMatches = new Map(
    orders.map((order) => [order.id, getFlagMatchesForOrder(order, customerReviewFlags)]),
  );

  return (
    <main id="top" className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-6">
            <AdminOrderAlerts latestOrderId={latestOrderId} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Admin Orders
          </h1>
          <p className="mt-2 text-sm text-muted">
            Review orders, payment method, customer contact details, delivery
            address, and shipping progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin"
            className="rounded-xl2 border border-line bg-white px-5 py-3 text-sm font-extrabold text-ink shadow-soft hover:bg-panel"
          >
            Admin home
          </Link>

          <Link
            href="/admin/reports"
            className="rounded-xl2 border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-extrabold text-emerald-800 shadow-soft hover:bg-emerald-100"
          >
            Bank & accountant centre
          </Link>

          <Link
            href="/admin/customers"
            className="rounded-xl2 bg-accent px-5 py-3 text-sm font-extrabold text-white shadow-soft hover:bg-accent/90"
          >
            Customer database
          </Link>
        </div>
      </div>

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/orders?status=awaiting-dispatch" className="rounded-[1.5rem] border border-amber-200 bg-amber-50 p-5 shadow-soft transition hover:-translate-y-0.5">
          <div className="text-xs font-extrabold uppercase tracking-wide text-amber-800">Awaiting dispatch</div>
          <div className="mt-2 text-3xl font-black text-amber-950">{awaitingDispatch}</div>
          <div className="mt-1 text-sm text-amber-800">Paid, not yet labelled</div>
        </Link>
        <Link href="/admin/orders?status=ready-to-ship" className="rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-5 shadow-soft transition hover:-translate-y-0.5">
          <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">Tracking ready</div>
          <div className="mt-2 text-3xl font-black text-emerald-950">{readyToShip}</div>
          <div className="mt-1 text-sm text-emerald-800">Ready to mark shipped</div>
        </Link>
        <Link href="/admin/orders?status=shipped" className="rounded-[1.5rem] border border-blue-200 bg-blue-50 p-5 shadow-soft transition hover:-translate-y-0.5">
          <div className="text-xs font-extrabold uppercase tracking-wide text-blue-800">Shipped</div>
          <div className="mt-2 text-3xl font-black text-blue-950">{shippedCount}</div>
          <div className="mt-1 text-sm text-blue-800">Completed fulfilments</div>
        </Link>
        <div className="rounded-[1.5rem] border border-purple-200 bg-purple-50 p-5 shadow-soft">
          <div className="text-xs font-extrabold uppercase tracking-wide text-purple-800">Paid revenue shown</div>
          <div className="mt-2 text-3xl font-black text-purple-950">{formatGBP(paidRevenue)}</div>
          <div className="mt-1 text-sm text-purple-800">Within loaded orders</div>
        </div>
      </section>

      <section className="mb-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-slate-600">Checkout protection</div>
            <div className="mt-1 text-lg font-extrabold text-ink">
              {checkoutProtection.blockedLast24Hours} blocked attempt{checkoutProtection.blockedLast24Hours === 1 ? "" : "s"} in the last 24 hours
            </div>
            <p className="mt-1 text-sm text-muted">
              Rate limits and bot checks are active. Customer identifiers are logged as one-way hashes only.
            </p>
          </div>
          <a
            href="#blocked-attempts"
            className="rounded-xl2 border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-extrabold text-amber-800 hover:bg-amber-100"
          >
            View blocked attempts
          </a>
        </div>
      </section>

      <CheckoutProtectionPanel entries={checkoutProtection.recent} />

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          ["", "Paid & fulfilment"],
          ["all", "All orders"],
          ["awaiting-dispatch", "Awaiting dispatch"],
          ["ready-to-ship", "Tracking ready"],
          ["paid", "Paid"],
          ["pending", "Pending"],
          ["shipped", "Shipped"],
          ["cancelled", "Cancelled"],
        ].map(([value, label]) => (
          <Link
            key={value || "all"}
            href={`/admin/orders${value ? `?status=${value}` : ""}`}
            className={
              "rounded-full border px-4 py-2 text-sm font-extrabold shadow-soft " +
              (statusFilter === value
                ? "border-accent bg-accent text-white"
                : "border-line bg-white text-ink hover:bg-panel")
            }
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="mb-6 rounded-[1.5rem] border border-line bg-white p-5 shadow-soft">
        <form
          className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]"
          action="/admin/orders"
        >
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
              Search orders
            </span>
            <input
              name="q"
              defaultValue={searchQuery}
              placeholder="Order number, customer email, name, tracking, postcode or product"
              className="mt-2 w-full rounded-xl2 border border-line bg-panel px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-accent focus:bg-white"
            />
          </label>
          <input type="hidden" name="limit" value={limit} />
          {statusFilter ? <input type="hidden" name="status" value={statusFilter} /> : null}
          <button
            type="submit"
            className="self-end rounded-xl2 bg-accent px-5 py-3 text-sm font-extrabold text-white shadow-soft hover:bg-accent/90"
          >
            Search
          </button>
          {searchQuery ? (
            <Link
              href={statusFilter ? `/admin/orders?status=${statusFilter}` : "/admin/orders"}
              className="self-end rounded-xl2 border border-line bg-white px-5 py-3 text-center text-sm font-extrabold text-ink shadow-soft hover:bg-panel"
            >
              Clear
            </Link>
          ) : null}
        </form>
        {searchQuery ? (
          <p className="mt-3 text-sm text-muted">
            Showing {orders.length} result{orders.length === 1 ? "" : "s"} for
            <span className="font-extrabold text-ink"> {searchQuery}</span>.
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Search by order number, customer email, name, phone, tracking
            number, postcode, Stripe session or product name. Exact PP order-number searches also check the database directly and repair a missing index entry when found.
          </p>
        )}
      </div>
      {!isKvConfigured() ? (
        <div className="rounded-[1.75rem] border border-line bg-white p-6 shadow-soft">
          <div className="text-lg font-extrabold text-ink">
            Redis is not configured
          </div>
          <div className="mt-2 text-sm text-muted">
            Add REDIS_URL to your environment variables to view orders.
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[1.75rem] border border-line bg-white p-6 shadow-soft">
          <div className="text-lg font-extrabold text-ink">
            {searchQuery ? "No matching orders found" : "No orders yet"}
          </div>
          <div className="mt-2 text-sm text-muted">
            {searchQuery
              ? "Try the full order number, email address, customer name, postcode or tracking number."
              : "Orders will appear here once customers place them."}
          </div>
        </div>
      ) : (
        <>
          <div id="orders-list" className="scroll-mt-6 space-y-5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-[1.75rem] border border-line bg-white p-6 shadow-soft"
              >
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-lg font-extrabold text-ink">
                        {order.id}
                      </div>
                      <StatusBadge status={order.status} />
                      <PaymentMethodBadge paymentMethod={order.paymentMethod} />
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-800">
                        Previous orders: {previousOrderCounts.get(order.id) || 0}
                      </span>
                      {(reviewFlagMatches.get(order.id) || []).length > 0 ? (
                        <span className="rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-extrabold text-red-800">
                          FLAGGED FOR REVIEW
                        </span>
                      ) : null}
                      {order.status === "pending" && order.paymentMethod === "card" && order.stripeSessionId ? (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800">
                          Payment not completed
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 text-sm text-muted">
                      {formatDate(order.createdAt)}
                    </div>

                    {(reviewFlagMatches.get(order.id) || []).length > 0 ? (
                      <div className="mt-4 rounded-xl2 border border-red-300 bg-red-50 p-4 text-sm text-red-900">
                        <div className="font-extrabold">Manual review required before fulfilment</div>
                        <div className="mt-1 text-xs leading-5">
                          This order matches {reviewFlagMatches.get(order.id)?.length || 0} active customer review flag{(reviewFlagMatches.get(order.id)?.length || 0) === 1 ? "" : "s"}. Review the reason and matching details in Actions before processing the order.
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl2 border border-line bg-panel p-4">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
                          Customer
                        </div>
                        <div className="mt-2 text-sm font-extrabold text-ink">
                          {order.name || "—"}
                        </div>
                        <div className="mt-1 text-sm text-muted">
                          {order.email || "—"}
                        </div>
                        <div className="mt-1 text-sm text-muted">
                          {order.phone ? order.phone : "Phone not provided"}
                        </div>
                        <div className={"mt-3 mr-2 inline-flex rounded-full px-3 py-1 text-xs font-extrabold " + (order.researchUseAccepted ? "border border-blue-200 bg-blue-50 text-blue-700" : "border border-line bg-white text-muted")}>
                          {order.researchUseAccepted ? `Research declaration accepted${order.researchUseAcceptedAt ? ` · ${formatDate(order.researchUseAcceptedAt)}` : ""}` : "No recorded research declaration"}
                        </div>
                        <div
                          className={
                            "mt-3 inline-flex rounded-full px-3 py-1 text-xs font-extrabold " +
                            (order.marketingOptIn
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border border-line bg-white text-muted")
                          }
                        >
                          {order.marketingOptIn
                            ? "Opted in for updates"
                            : "No marketing opt-in"}
                        </div>
                      </div>

                      <div className="rounded-xl2 border border-line bg-panel p-4">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
                          Order Summary
                        </div>
                        <div className="mt-2 text-sm text-ink">
                          <span className="font-extrabold">Total:</span>{" "}
                          {formatGBP(order.total)}
                        </div>
                        <div className="mt-1 text-sm text-ink">
                          <span className="font-extrabold">Subtotal:</span>{" "}
                          {formatGBP(order.subtotal)}
                        </div>
                        <div className="mt-1 text-sm text-ink">
                          <span className="font-extrabold">Shipping:</span>{" "}
                          {order.shipping > 0
                            ? formatGBP(order.shipping)
                            : "Free"}
                        </div>
                        {order.subtotal + order.shipping > order.total + 0.001 ? (
                          <div className="mt-1 text-sm text-amber-700">
                            <span className="font-extrabold">Legacy promotion/discount:</span>{" "}
                            −{formatGBP(order.subtotal + order.shipping - order.total)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl2 border border-line bg-panel p-4">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
                          Shipping Region
                        </div>
                        <div className="mt-2 text-sm font-extrabold text-ink">
                          {order.shippingRegion}
                        </div>
                        <div className="mt-1 text-sm text-muted">
                          {formatCountry(order.shippingAddress?.country || "")}
                        </div>
                      </div>

                      <div className="rounded-xl2 border border-line bg-panel p-4">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
                          Final Shipping Address
                        </div>
                        <div className="mt-2 space-y-1 text-sm text-ink">
                          {order.shippingAddress?.name ? (
                            <div className="font-extrabold">
                              {order.shippingAddress.name}
                            </div>
                          ) : null}

                          <div>{order.shippingAddress?.line1 || "—"}</div>

                          {order.shippingAddress?.line2 ? (
                            <div>{order.shippingAddress.line2}</div>
                          ) : null}

                          <div>
                            {[
                              order.shippingAddress?.city,
                              order.shippingAddress?.state,
                            ]
                              .filter(Boolean)
                              .join(", ") || "—"}
                          </div>

                          <div>{order.shippingAddress?.postalCode || "—"}</div>

                          <div>
                            {formatCountry(
                              order.shippingAddress?.country || "",
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl2 border border-line bg-panel p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
                        Items
                      </div>
                      <div className="mt-3 space-y-3">
                        {order.items.map((item, index) => (
                          <div
                            key={`${order.id}-${item.id}-${index}`}
                            className="rounded-xl2 border border-line bg-white p-3"
                          >
                            <div className="text-sm font-extrabold text-ink">
                              {item.name}
                            </div>
                            <div className="mt-1 text-sm text-muted">
                              Qty {item.qty} —{" "}
                              {formatGBP(orderLineTotalGBP(item))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {order.refundedAmount > 0 ||
                    order.adjustedTotal !== null ||
                    order.adminNote ? (
                      <div className="mt-5 rounded-xl2 border border-amber-200 bg-amber-50 p-4">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
                          Manual adjustment record
                        </div>

                        <div className="mt-3 grid gap-2 text-sm text-amber-900">
                          {order.refundedAmount > 0 ? (
                            <div>
                              <span className="font-extrabold">
                                Refund recorded:
                              </span>{" "}
                              {formatGBP(order.refundedAmount)}
                            </div>
                          ) : null}

                          {order.adjustedTotal !== null ? (
                            <div>
                              <span className="font-extrabold">
                                Adjusted total:
                              </span>{" "}
                              {formatGBP(order.adjustedTotal)}
                            </div>
                          ) : null}

                          {order.adminNote ? (
                            <div>
                              <span className="font-extrabold">Note:</span>{" "}
                              {order.adminNote}
                            </div>
                          ) : null}

                          {order.cancelledAt ? (
                            <div>
                              <span className="font-extrabold">Cancelled:</span>{" "}
                              {formatDate(order.cancelledAt)}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                    <div className="mt-5 grid gap-2 text-sm text-muted">
                      {order.paidAt ? (
                        <div>
                          <span className="font-extrabold text-ink">Paid:</span>{" "}
                          {formatDate(order.paidAt)}
                        </div>
                      ) : null}

                      {order.shippedAt ? (
                        <div>
                          <span className="font-extrabold text-ink">
                            Shipped:
                          </span>{" "}
                          {formatDate(order.shippedAt)}
                        </div>
                      ) : null}

                      {order.trackingNumber ? (
                        <div>
                          <span className="font-extrabold text-ink">
                            Tracking:
                          </span>{" "}
                          {order.trackingNumber}
                        </div>
                      ) : null}

                      {order.stripeSessionId ? (
                        <div>
                          <span className="font-extrabold text-ink">
                            Stripe session:
                          </span>{" "}
                          {order.stripeSessionId}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="rounded-xl2 border border-line bg-panel p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-extrabold text-ink">Actions</div>
                      <Link
                        href={`/admin/orders/${encodeURIComponent(order.id)}/print`}
                        target="_blank"
                        className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-extrabold text-ink hover:bg-panel"
                      >
                        Print packing slip
                      </Link>
                    </div>
                    <div className="mt-4">
                      <OrderStatusControls order={order} />
                    </div>
                    <div className="mt-4">
                      <CustomerReviewFlagControls
                        orderId={order.id}
                        matches={reviewFlagMatches.get(order.id) || []}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!searchQuery ? (
            <div className="mt-8 flex justify-center">
              <Link
                href={`/admin/orders?limit=${nextLimit}${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}#orders-list`}
                className="inline-flex rounded-xl2 bg-accent px-6 py-3 text-sm font-extrabold text-white shadow-soft hover:bg-accent/90"
              >
                Load 100 older orders
              </Link>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
