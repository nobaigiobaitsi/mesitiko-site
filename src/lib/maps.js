// Only the public circle may be used for a listing on the results map.
export function publicArea(area) {
  return Number.isFinite(area?.lat) && Math.abs(area.lat) <= 85 &&
    Number.isFinite(area.lng) && Math.abs(area.lng) <= 180 &&
    [200, 300, 500, 1000].includes(area.radius) ? area : null;
}

export function groupAreas(results) {
  const grouped = new Map();
  for (const property of results) {
    const area = publicArea(property.mapArea);
    if (!area || property.status === "hidden") continue;
    const key = [area.lat,area.lng].join(",");
    if (!grouped.has(key)) grouped.set(key, { ...area, listings: [] });
    const group = grouped.get(key);
    group.radius = Math.max(group.radius, area.radius);
    group.listings.push(property);
  }
  return [...grouped.values()];
}

// Render only supported Google Maps embeds; empty/relative URLs load our own site.
export function propertyMapUrl(value, lang) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !["www.google.com", "maps.google.com"].includes(url.hostname) ||
      url.username || url.password || url.port
    ) return null;
    const embed = /^\/maps\/embed(?:\/|$)/.test(url.pathname);
    const query = /^\/maps\/?$/.test(url.pathname) && url.searchParams.get("q")?.trim();
    if (!embed && !query) return null;
    if (query) url.searchParams.set("output", "embed");
    url.searchParams.set("hl", lang === "el" ? "el" : "en");
    return url.href;
  } catch {
    return null;
  }
}
