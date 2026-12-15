import { prepareCrmCatalog } from "./crm-catalog.mjs";
import { build, loadEnv } from "vite";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { normalizeBasePath, absoluteUrl, withBase } from "../src/lib/urls.js";
import { escapeHtml, renderSeoHead } from "../src/lib/seoHead.js";

// React is rendered only during the build. Deploying dist/ needs no Node server.
const env = {
  ...loadEnv("production", process.cwd(), "VITE_"),
  ...process.env,
};
const base = normalizeBasePath(env.VITE_BASE_PATH || "/");
const origin = env.VITE_SITE_URL?.trim() || "https://leafproperties.gr";
const parsedOrigin = new URL(origin);
if (
  !["https:", "http:"].includes(parsedOrigin.protocol) ||
  parsedOrigin.pathname !== "/" ||
  parsedOrigin.search ||
  parsedOrigin.hash
) {
  throw new Error(
    "VITE_SITE_URL must be an origin, e.g. https://example.com. Put a repository subpath in VITE_BASE_PATH.",
  );
}
const config = { origin: parsedOrigin.origin, base };
const dist = path.resolve("dist");
const serverOutput = path.resolve(".ssg");

const crmCatalog = await prepareCrmCatalog(env);
try {
  await build();
  // Also discard unused legacy media if it still exists in an older checkout.
  await rm(path.join(dist, "properties"), { recursive: true, force: true });
  const template = await readFile(path.join(dist, "index.html"), "utf8");
  await build({
    publicDir: false,
    build: {
      ssr: "src/entry-server.jsx",
      outDir: serverOutput,
      emptyOutDir: true,
    },
  });
  const { renderRoute, getStaticRoutes, aliases } = await import(
    pathToFileURL(path.join(serverOutput, "entry-server.js"))
  );
  const routes = getStaticRoutes();
  const listingLinks = {};
  const writePage = async (file, html) => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html);
  };
  for (const route of [...routes, { path: "/404/" }]) {
    const { html, meta } = renderRoute(route.path, config);
    if (route.lang === "el" && route.pageKey.startsWith("property-")) {
      // Imported listings can have a legacy page key. The public cover
      // directory always uses the CRM property ID, even after a slug change.
      const id = new URL(meta.image).pathname.match(/\/_crm\/([a-f0-9-]{36})\//i)?.[1];
      if (id) listingLinks[id] = withBase(route.path, base);
    }
    const page = template
      .replace('<html lang="el">', `<html lang="${meta.lang}">`)
      .replace("<!--app-head-->", renderSeoHead(meta))
      .replace(
        '<div id="root"></div>',
        `<div id="root" data-route="${escapeHtml(route.path)}">${html}</div>`,
      );
    const file =
      route.path === "/404/"
        ? path.join(dist, "404.html")
        : path.join(dist, route.path.slice(1), "index.html");
    await writePage(file, page);
  }
  for (const [from, to] of Object.entries(aliases)) {
    const target = escapeHtml(withBase(to, base));
    await writePage(
      path.join(dist, from.slice(1), "index.html"),
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=${target}"><link rel="canonical" href="${escapeHtml(absoluteUrl(to, origin, base))}"><title>LEAF · Redirect</title></head><body><a href="${target}">Continue to LEAF</a></body></html>`,
    );
  }
  const urls = routes
    .map((route) => {
      const { meta } = renderRoute(route.path, config);
      const alternates = meta.alternates
        .map(
          (item) =>
            `<xhtml:link rel="alternate" hreflang="${item.lang}" href="${escapeHtml(item.href)}"/>`,
        )
        .join("");
      return `  <url><loc>${escapeHtml(meta.canonical)}</loc>${alternates}</url>`;
    })
    .join("\n");
  await writeFile(
    path.join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
  );
  await writeFile(
    path.join(dist, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${absoluteUrl("/sitemap.xml", origin, base)}\n`,
  );
  await writeFile(path.join(dist, "listing-links.json"), JSON.stringify(listingLinks));
  await writeFile(path.join(dist, "publication-status.json"), JSON.stringify({
    source: crmCatalog.enabled ? "crm" : "disabled",
    revision: crmCatalog.enabled ? crmCatalog.revision : null,
    count: crmCatalog.enabled ? crmCatalog.count : 0,
    built_at: new Date().toISOString(),
  }));
  // Cloudflare serves 404.html via assets.not_found_handling in wrangler.jsonc.
  console.log(
    `\nPrerendered ${routes.length} bilingual pages, 404, aliases, sitemap and robots.txt (base: ${base}).`,
  );
} finally {
  await crmCatalog.cleanup();
  await rm(serverOutput, { recursive: true, force: true });
}
