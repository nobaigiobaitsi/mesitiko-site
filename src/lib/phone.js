import { useSyncExternalStore } from "react";
import { routes } from "../data/routes.js";

// Keep this in sync with phone.css. A short landscape window on a computer
// must continue to use the desktop layout.
const query =
  "(max-width: 650px), (pointer: coarse) and (max-width: 960px) and (max-height: 500px)";
export function isPhone() {
  return window.matchMedia(query).matches;
}
function subscribe(notify) {
  const view = window.matchMedia(query);
  view.addEventListener("change", notify);
  return () => view.removeEventListener("change", notify);
}
export function usePhone() {
  return useSyncExternalStore(subscribe, isPhone, () => false);
}

export function listingViews(pageKey, lang, search) {
  const catalog = pageKey === "rent" || pageKey === "buy";
  const path = routes[catalog ? pageKey : "buy"][lang];
  const params = new URLSearchParams(catalog ? search : "");
  const map = params.get("view") === "map";
  params.delete("view");
  const list = path + (params.size ? "?" + params : "");
  params.set("view", "map");
  return {
    list,
    map: path + "?" + params,
    active: catalog
      ? map
        ? "map"
        : "list"
      : pageKey === "contact"
        ? "contact"
        : null,
  };
}

// Preserve only positions from this tab and only for the exact results entry.
const positions = new Map();
export function rememberResults(key) {
  positions.set(key, window.scrollY);
  if (positions.size > 30) positions.delete(positions.keys().next().value);
}
export function resultsPosition(location) {
  return (
    positions.get(location.key) ??
    positions.get(location.state?.resultsKey) ??
    0
  );
}

export function whatsappLink(base, ref, url, lang) {
  const intro =
    lang === "el"
      ? "Καλησπέρα σας! Θα ήθελα πληροφορίες για το ακίνητο"
      : "Hello! I would like more information about property";
  const link = new URL(base);
  link.searchParams.set("text", `${intro} ${ref}.\n${url}`);
  return link.href;
}
