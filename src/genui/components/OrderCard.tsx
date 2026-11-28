import { defineComponent } from "@openuidev/react-lang";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { api } from "../../api/api";
import type { KitchenStatus, Order } from "../../api/types";
import { useI18n } from "../../i18n/i18n";
import { UUID, useGenUI } from "../context";

const POLL_MS = 3000;
const STEPS: KitchenStatus[] = ["confirmed", "preparing", "served"];
const statusKey = (s: KitchenStatus) => `order.status.${s}` as const;

function Stars({ value, onChange, label }: { value: number; onChange?: (n: number) => void; label: string }) {
  return (
    <span className="stars" role={onChange ? "radiogroup" : undefined} aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={String(n)}
            className={n <= value ? "star star--on" : "star"}
            onClick={() => onChange(n)}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= value ? "star star--on" : "star"}>
            ★
          </span>
        ),
      )}
    </span>
  );
}

function OrderCardView({ orderId }: { orderId: string }) {
  const { t, money } = useI18n();
  const { busy, readOnly } = useGenUI();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const valid = UUID.test(orderId ?? "");

  // Load on mount, and again whenever a reply finishes (`busy` → false) while this is still a draft: the agent
  // may have replaced it with a newer cart, which cancels it. Other states only change by polling or a button.
  useEffect(() => {
    if (!valid || (order && (busy || order.status !== "draft"))) return;
    let alive = true;
    api
      .order(orderId)
      .then((o) => alive && setOrder(o))
      .catch(() => alive && setError(t("order.notFound")));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `order` only gates the first load
  }, [orderId, valid, busy]);

  // Poll while the kitchen is working on it; stop when served/cancelled or unmounted.
  const status = order?.status;
  useEffect(() => {
    if (status !== "confirmed" && status !== "preparing") return;
    const timer = setInterval(() => {
      api.order(orderId).then(setOrder).catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [status, orderId]);

  const act = useCallback(
    async (fn: () => Promise<Order>) => {
      setWorking(true);
      setError(null);
      try {
        setOrder(await fn());
      } catch (e) {
        setError(e instanceof Error ? e.message : t("chat.error"));
      } finally {
        setWorking(false);
      }
    },
    [t],
  );

  if (!valid) return <div className="card card--skeleton" aria-hidden="true" />;
  if (!order) return error ? <div className="card muted">{error}</div> : <div className="card card--skeleton" />;

  const unrated = order.items.filter((l) => !l.rating);
  const canSubmitRatings = unrated.length > 0 && unrated.every((l) => stars[l.id]);
  const stepIndex = STEPS.indexOf(order.status);

  return (
    <article className="card order">
      <header className="order__head">
        <div>
          <h4>{t("order.title")}</h4>
          <span className="muted">{order.restaurant_name}</span>
        </div>
        <span className={`status status--${order.status}`}>{t(statusKey(order.status))}</span>
      </header>

      <ul className="order__lines">
        {order.items.map((line) => (
          <li key={line.id}>
            <div className="order__line">
              <span>
                {line.quantity} × {line.name}
              </span>
              <span>{money(line.line_total)}</span>
            </div>
            {line.note && <div className="muted small">{line.note}</div>}
            {order.status === "served" &&
              (line.rating ? (
                <div className="order__rated">
                  <Stars value={line.rating.stars} label={t("order.stars", { n: line.rating.stars })} />
                  {line.rating.comment && <span className="muted small">“{line.rating.comment}”</span>}
                </div>
              ) : (
                !readOnly && (
                  <div className="order__rate">
                    <Stars
                      value={stars[line.id] ?? 0}
                      onChange={(n) => setStars((s) => ({ ...s, [line.id]: n }))}
                      label={t("order.rate")}
                    />
                    <input
                      className="input input--sm"
                      placeholder={t("order.commentPlaceholder")}
                      value={comments[line.id] ?? ""}
                      onChange={(e) => setComments((c) => ({ ...c, [line.id]: e.target.value }))}
                    />
                  </div>
                )
              ))}
          </li>
        ))}
      </ul>

      <div className="order__total">
        <span>{t("order.total")}</span>
        <strong>{money(order.total)}</strong>
      </div>

      {stepIndex >= 0 && (
        <ol className="progress" aria-label={t(statusKey(order.status))}>
          {STEPS.map((s, i) => (
            <li key={s} className={i <= stepIndex ? "progress__step progress__step--done" : "progress__step"}>
              <span className="progress__dot" />
              {t(statusKey(s))}
            </li>
          ))}
        </ol>
      )}

      {error && <p className="error small">{error}</p>}

      {order.status === "cancelled" && <p className="muted small">{t("order.replaced")}</p>}

      {!readOnly && order.status === "draft" && (
        <div className="row">
          <button
            type="button"
            className="btn btn--primary"
            disabled={working || busy}
            onClick={() => act(() => api.confirmOrder(order.id))}
          >
            {t("order.confirm")}
          </button>
          <button type="button" className="btn" disabled={working || busy} onClick={() => act(() => api.cancelOrder(order.id))}>
            {t("order.cancel")}
          </button>
        </div>
      )}

      {!readOnly && order.status === "served" && unrated.length > 0 && (
        <div className="row">
          <span className="muted small">{t("order.rate")}</span>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={!canSubmitRatings || working}
            onClick={() =>
              act(() =>
                api.rateOrder(
                  order.id,
                  unrated.map((l) => ({
                    order_item_id: l.id,
                    stars: stars[l.id],
                    ...(comments[l.id]?.trim() ? { comment: comments[l.id].trim() } : {}),
                  })),
                ),
              )
            }
          >
            {t("order.rateSubmit")}
          </button>
        </div>
      )}
      {order.status === "served" && unrated.length === 0 && (
        <p className="order__thanks">{t("order.thanks")}</p>
      )}
    </article>
  );
}

export const OrderCard = defineComponent({
  name: "OrderCard",
  description: "Show a draft order so the user can review and confirm it. Pass the order_id returned by propose_order.",
  props: z.object({
    orderId: z.string(),
  }),
  component: ({ props }) => <OrderCardView orderId={props.orderId as string} />,
});
