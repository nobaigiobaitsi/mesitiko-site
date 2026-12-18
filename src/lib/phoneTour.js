import { phoneTours } from "../data/phoneTours.js";

export function phoneTour(property, tours = phoneTours) {
  const value =
    tours.get(property.id) ||
    tours.get(property.reference) ||
    property.virtualTourUrl ||
    property.tourUrl;
  if (typeof value !== "string") return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const matterport =
    url.origin === "https://my.matterport.com" &&
    /^\/show\/?$/.test(url.pathname) &&
    /^[a-z0-9_-]+$/i.test(url.searchParams.get("m") || "");
  const kuula =
    url.origin === "https://kuula.co" &&
    /^\/share\/(collection\/)?[a-z0-9_-]+\/?$/i.test(url.pathname);
  return matterport || kuula ? url.href : null;
}
