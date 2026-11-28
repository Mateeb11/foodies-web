import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useEffect, useState } from "react";
import { z } from "zod";
import { api } from "../../api/api";
import type { MenuItemCard } from "../../api/types";
import { allergenLabel, localName, useI18n } from "../../i18n/i18n";
import { UUID, useGenUI } from "../context";


// Per-id cache shared by every card on the page; `null` = the API doesn't know this id.
const cache = new Map<string, MenuItemCard | null>();
const pending = new Map<string, Promise<void>>();

async function load(ids: string[]): Promise<void> {
  const missing = ids.filter((id) => !cache.has(id) && !pending.has(id));
  if (missing.length) {
    const p = api
      .menuItems(missing)
      .then((items) => {
        const byId = new Map(items.map((i) => [i.id, i]));
        for (const id of missing) cache.set(id, byId.get(id) ?? null);
      })
      .catch(() => {
        // Leave them uncached so a later render can retry.
      })
      .finally(() => missing.forEach((id) => pending.delete(id)));
    missing.forEach((id) => pending.set(id, p));
  }
  await Promise.all(ids.map((id) => pending.get(id)));
}

/** Only complete UUIDs are fetched, so half-streamed ids never hit the API. */
function useMenuItems(ids: string[]): { items: Map<string, MenuItemCard | null>; loading: boolean } {
  const valid = [...new Set(ids.filter((id) => UUID.test(id)))];
  const key = valid.join(",");
  const [, setTick] = useState(0);
  const loading = valid.some((id) => !cache.has(id));
  useEffect(() => {
    if (!key) return;
    let alive = true;
    load(key.split(",")).then(() => alive && setTick((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [key]);
  return { items: cache, loading };
}

type CardInput = { id: string; reason: string };

function MenuItemCardsView({ items }: { items: CardInput[] }) {
  const { t, locale, money } = useI18n();
  const { busy, readOnly } = useGenUI();
  const trigger = useTriggerAction();
  const list = (items ?? []).filter((i) => i && typeof i.id === "string");
  const { items: data, loading } = useMenuItems(list.map((i) => i.id));

  const shown = list.filter((i) => data.get(i.id));
  if (!shown.length) {
    return loading ? (
      <div className="cards">
        {list.slice(0, 3).map((_, n) => (
          <div key={n} className="card card--skeleton" aria-hidden="true" />
        ))}
      </div>
    ) : null;
  }

  return (
    <div className="cards">
      {shown.map(({ id, reason }) => {
        const item = data.get(id)!;
        const name = localName(locale, item);
        return (
          <article key={id} className="card dish">
            <header className="dish__head">
              <h4 className="dish__name">{name}</h4>
              <span className="dish__price">{money(item.price)}</span>
            </header>
            <div className="dish__meta">
              <span className="chip chip--muted">{item.category}</span>
              {item.spice_level > 0 && (
                <span className="chip" title={t("card.spice", { n: item.spice_level })}>
                  {"🌶".repeat(Math.min(item.spice_level, 3))}
                </span>
              )}
              {item.is_vegan ? (
                <span className="chip chip--green">{t("card.vegan")}</span>
              ) : item.is_vegetarian ? (
                <span className="chip chip--green">{t("card.vegetarian")}</span>
              ) : null}
              {item.allergens.map((a) => (
                <span key={a} className="chip chip--warn">
                  {allergenLabel(locale, a)}
                </span>
              ))}
            </div>
            {item.description && <p className="dish__desc">{item.description}</p>}
            {reason && (
              // dir, not just bidi: the accent bar (border-inline-start) must sit beside the text's own start.
              <p className="dish__reason" dir="auto">
                {reason}
              </p>
            )}
            {!readOnly && (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={busy || !item.is_available}
                onClick={() => trigger(t("card.orderMessage", { name }))}
              >
                {item.is_available ? t("card.orderThis") : t("card.unavailable")}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}

export const MenuItemCards = defineComponent({
  name: "MenuItemCards",
  description:
    "Show menu items as cards. Pass item ids from recommend/search_menu results and a short reason per item. Never pass names or prices.",
  props: z.object({
    items: z.array(z.object({ id: z.string(), reason: z.string() })),
  }),
  component: ({ props }) => <MenuItemCardsView items={props.items as CardInput[]} />,
});
