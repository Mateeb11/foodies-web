import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { api } from "../../api/api";
import type { Restaurant } from "../../api/types";
import { localName, useI18n } from "../../i18n/i18n";
import { useGenUI } from "../context";
import type { PickerMap } from "./leafletMap";

type Point = { lat: number; lng: number };

// One request per page for the full list, shared by every picker; a failure is retried on the next mount.
let restaurantsOnce: Promise<Restaurant[]> | null = null;
function loadRestaurants(): Promise<Restaurant[]> {
  restaurantsOnce ??= api.restaurants().catch(() => {
    restaurantsOnce = null;
    return [];
  });
  return restaurantsOnce;
}

function RestaurantPickerView() {
  const { t, locale } = useI18n();
  const { busy, readOnly } = useGenUI();
  const trigger = useTriggerAction();
  const mapEl = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<PickerMap | null>(null);
  const [all, setAll] = useState<Restaurant[]>([]);
  const [nearby, setNearby] = useState<Restaurant[] | null>(null);
  const [pin, setPin] = useState<Point | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const label = (r: Restaurant) => localName(locale, r);

  useEffect(() => {
    loadRestaurants().then(setAll);
  }, []);

  useEffect(() => {
    if (!pin) return;
    let alive = true;
    api
      .restaurants(pin)
      .then((list) => alive && setNearby(list))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pin]);

  useEffect(() => {
    const el = mapEl.current;
    if (!el) return;
    let disposed = false;
    let created: PickerMap | null = null;
    import("./leafletMap").then(({ createPickerMap }) => {
      if (disposed) return;
      created = createPickerMap(el, { onPin: setPin, onRestaurant: (r) => setHighlight(r.id) });
      setMap(created);
    });
    return () => {
      disposed = true;
      created?.destroy();
    };
  }, []);

  useEffect(() => {
    map?.setRestaurants(all, (r) => localName(locale, r));
  }, [all, locale, map]);

  const choose = (r: Restaurant) =>
    trigger(t("picker.atRestaurant", { name: r.name }), undefined, { params: { restaurant_id: r.id } });
  const usePin = () => pin && trigger(t("picker.here"), undefined, { params: { location: pin } });
  const disabled = busy || readOnly;
  const list = (nearby ?? all).slice(0, nearby ? 5 : 8);

  return (
    <div className="card picker">
      <h4>{t("picker.title")}</h4>
      <p className="muted small">{t("picker.hint")}</p>
      <div ref={mapEl} className="picker__map" />
      <div className="row">
        <button type="button" className="btn btn--primary btn--sm" disabled={!pin || disabled} onClick={usePin}>
          {t("picker.usePin")}
        </button>
        <select
          className="input input--sm"
          value=""
          disabled={disabled || !all.length}
          onChange={(e) => {
            const r = all.find((x) => x.id === e.target.value);
            if (r) choose(r);
          }}
        >
          <option value="">{t("picker.select")}</option>
          {all.map((r) => (
            <option key={r.id} value={r.id}>
              {label(r)} · {r.cuisine}
            </option>
          ))}
        </select>
      </div>
      <ul className="plain-list">
        {list.map((r) => (
          <li key={r.id} className={highlight === r.id ? "picker__row picker__row--hl" : "picker__row"}>
            <div>
              <strong>{label(r)}</strong>{" "}
              {r.inside && <span className="chip chip--green">{t("picker.youreHere")}</span>}
              <div className="muted small">
                {r.cuisine} · {r.district}
                {r.distance_m != null && !r.inside && ` · ${t("picker.away", { km: (r.distance_m / 1000).toFixed(1) })}`}
              </div>
            </div>
            <button type="button" className="btn btn--sm" disabled={disabled} onClick={() => choose(r)}>
              {t("picker.choose")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const RestaurantPicker = defineComponent({
  name: "RestaurantPicker",
  description:
    "Show a map so the user can pick their restaurant or drop a pin. Use when you need the restaurant and the user has not named one.",
  props: z.object({}),
  component: () => <RestaurantPickerView />,
});
