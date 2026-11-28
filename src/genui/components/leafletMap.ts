// Loaded with a dynamic import: Leaflet touches `window` on load, which must not happen in Node
// (prompt generation, tests) or before a picker is actually on screen.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Restaurant } from "../../api/types";

export const RIYADH = { lat: 24.7136, lng: 46.6753, zoom: 11 };

const PIN_SVG = `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 28 25 28 14.5 28 7 22.4 1.5 15 1.5S2 7 2 14.5C2 25 15 39 15 39Z" fill="var(--primary)" stroke="#fff" stroke-width="2.5"/><circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>`;

// Inline SVG / HTML icons: no marker images to fix up for Vite, nothing fetched but tiles.
const pinIcon = L.divIcon({ html: PIN_SVG, className: "map-pin", iconSize: [30, 40], iconAnchor: [15, 39] });
const restaurantIcon = L.divIcon({ html: "🍽️", className: "map-restaurant", iconSize: [28, 28], iconAnchor: [14, 14] });

export interface PickerMap {
  setRestaurants(list: Restaurant[], labelOf: (r: Restaurant) => string): void;
  destroy(): void;
}

export function createPickerMap(
  el: HTMLElement,
  handlers: { onPin: (p: { lat: number; lng: number }) => void; onRestaurant: (r: Restaurant) => void },
): PickerMap {
  const map = L.map(el, { center: [RIYADH.lat, RIYADH.lng], zoom: RIYADH.zoom });
  map.attributionControl.setPrefix(false);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  }).addTo(map);

  let pin: L.Marker | null = null;
  map.on("click", (e: L.LeafletMouseEvent) => {
    const p = { lat: e.latlng.lat, lng: e.latlng.lng };
    if (pin) pin.setLatLng(e.latlng);
    else pin = L.marker(e.latlng, { icon: pinIcon }).addTo(map);
    handlers.onPin(p);
  });

  const layer = L.layerGroup().addTo(map);
  return {
    setRestaurants(list, labelOf) {
      layer.clearLayers();
      for (const r of list) {
        L.marker([r.lat, r.lng], { icon: restaurantIcon, title: labelOf(r) })
          .bindTooltip(labelOf(r), { direction: "top", offset: [0, -12] })
          .on("click", () => handlers.onRestaurant(r))
          .addTo(layer);
      }
    },
    destroy() {
      map.remove();
    },
  };
}
