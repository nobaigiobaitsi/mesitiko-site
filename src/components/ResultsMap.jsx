import { useEffect, useMemo, useRef, useState } from "react";
import { groupAreas } from "../lib/maps.js";
import { formatPrice } from "../lib/listings.js";

export function ResultsMap({ results, lang }) {
  const groups = useMemo(() => groupAreas(results), [results]);
  const host = useRef(null);
  const [picked, setPicked] = useState(null);
  const [failed, setFailed] = useState(false);
  const el = lang === "el";
  const shown = groups.reduce((n, group) => n + group.listings.length, 0);
  useEffect(() => {
    if (!groups.length) return;
    const container = host.current;
    let disposed = false,
      map,
      resize;
    async function start() {
      const module = await import("leaflet");
      if (disposed) return;
      const L = module.default ?? module;
      map = L.map(container, {
        scrollWheelZoom: false,
        maxZoom: 18,
        zoomControl: false,
      });
      map.attributionControl.setPrefix(false);
      L.control
        .zoom({
          position: "topright",
          zoomInTitle: el ? "Μεγέθυνση" : "Zoom in",
          zoomOutTitle: el ? "Σμίκρυνση" : "Zoom out",
        })
        .addTo(map);
      const bounds = L.latLngBounds([]);
      groups.forEach(({ lat, lng, radius, listings }, index) => {
        const center = L.latLng(lat, lng);
        bounds.extend(center.toBounds(2 * radius));
        L.circle(center, {
          radius,
          color: "#216345",
          fillOpacity: 0.18,
          weight: 2,
        })
          .addTo(map)
          .on("click", () => setPicked(index));
        const count = listings.length;
        const label =
          (listings[0].locales[lang].cardAddress || (el ? "Περιοχή" : "Area")) +
          " · " +
          count;
        L.marker(center, {
          title: label,
          alt: label,
          icon: L.divIcon({
            className: "lp-zone",
            iconSize: [44, 44],
            html: String(count),
          }),
        })
          .addTo(map)
          .on("click", () => setPicked(index));
      });
      map.fitBounds(bounds, { padding: [38, 38], maxZoom: 15, animate: false });
      const tiles = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 18,
          referrerPolicy: "strict-origin",
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        },
      );
      tiles.on("load", () => {
        if (!disposed)
          setFailed(!container.querySelector("img.leaflet-tile-loaded"));
      });
      tiles.addTo(map);
      resize = new ResizeObserver(() => map.invalidateSize());
      resize.observe(container);
    }
    start().catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      resize?.disconnect();
      map?.remove();
    };
  }, [groups, el, lang]);

  function jump(id) {
    const card = document.getElementById("lp-result-" + id);
    card?.querySelector("h2 a")?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "start" });
  }
  if (!shown)
    return (
      <p className="lp-map-note">
        {el
          ? "Δεν υπάρχουν διαθέσιμες περιοχές στον χάρτη για αυτά τα ακίνητα. Δείτε τη λίστα παρακάτω."
          : "These properties have no mapped areas. See the list below."}
      </p>
    );
  return (
    <div className="lp-map">
      <div className="leaf-area-map" hidden={failed}>
        <div
          ref={host}
          className="leaf-area-surface"
          role="region"
          aria-label={
            el ? "Ενδεικτικές περιοχές ακινήτων" : "Approximate property areas"
          }
        />
      </div>
      <p className="lp-map-note" role="status">
        {failed
          ? el
            ? "Ο χάρτης δεν φορτώθηκε. Όλα τα ακίνητα εμφανίζονται στη λίστα."
            : "Map unavailable. All results are listed below."
          : el
            ? `Ενδεικτικές περιοχές για ${shown} από ${results.length} ακίνητα. Πατήστε έναν κύκλο για επιλογή.`
            : `Approximate areas for ${shown} of ${results.length} properties. Tap a circle to select.`}
      </p>
      <div aria-live="polite">
        {groups[picked]?.listings.map((p) => (
          <button
            type="button"
            className="lp-map-item"
            key={p.id}
            onClick={() => jump(p.id)}
          >
            {p.locales[lang].cardTitle} · {formatPrice(p.price, lang)} ↓
          </button>
        ))}
      </div>
    </div>
  );
}
