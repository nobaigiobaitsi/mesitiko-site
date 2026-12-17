import { useSyncExternalStore } from "react";
import { properties } from "../data/properties.js";

const key = "leaf.favorites.v1";
const empty = new Set();
const visible = new Set(
  properties.filter((p) => p.status !== "hidden").map((p) => p.id),
);
let saved;
const listeners = new Set();

function read() {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) return new Set(ids.filter((id) => visible.has(id)));
  } catch {
    // Browsers can disable storage. Keep favourites in memory in that case.
  }
  return empty;
}
function snapshot() {
  return (saved ??= read());
}
function notify() {
  listeners.forEach((fn) => fn());
}
function sync(event) {
  if (event.key === key || event.key === null) {
    saved = read();
    notify();
  }
}
function subscribe(fn) {
  if (!listeners.size) window.addEventListener("storage", sync);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("storage", sync);
  };
}
export function useFavorites() {
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}
export function toggleFavorite(id) {
  if (!visible.has(id)) return;
  saved = new Set(snapshot());
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  try {
    localStorage.setItem(key, JSON.stringify([...saved]));
  } catch {
    // The in-memory list still works during navigation.
  }
  notify();
}
