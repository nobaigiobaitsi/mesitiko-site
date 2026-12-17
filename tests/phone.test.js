import test from "node:test";
import assert from "node:assert/strict";
import { groupAreas, publicArea } from "../src/lib/maps.js";
import { whatsappLink, resultsPosition } from "../src/lib/phone.js";
import { absoluteUrl } from "../src/lib/urls.js";

test("Mobile map groups shared public areas, skips hidden and unmapped homes", () => {
  const area = { lat: 37.85, lng: 23.79, radius: 300 };
  const groups = groupAreas([
    { id: "a", mapArea: area },
    { id: "b", mapArea: { ...area, radius: 500 } },
    { id: "secret", status: "hidden", mapArea: area },
    { id: "c", mapUrl: "https://maps.google.com/maps?q=Athens" },
    { id: "d", mapArea: { ...area, lat: 37.87 } },
  ]);
  assert.equal(groups.length, 2);
  assert.deepEqual(
    groups[0].listings.map((p) => p.id),
    ["a", "b"],
  );
  assert.equal(groups[0].radius, 500);
  assert.equal(area.radius, 300);
  for (const entry of [
    null,
    {},
    { ...area, lat: Infinity },
    { ...area, lng: -181 },
    { ...area, radius: 0 },
  ])
    assert.equal(publicArea(entry), null);
});

test("WhatsApp draft keeps the property reference and language-specific canonical URL", () => {
  for (const lang of ["el", "en"]) {
    const page = absoluteUrl(
      lang === "el" ? "/βούλα/" : "/en/voula/",
      "https://leafproperties.gr",
      "/homes/",
    );
    const target = new URL(
      whatsappLink("https://wa.me/306985868836", "LF-12 & 34", page, lang),
    );
    const message = target.searchParams.get("text");
    assert.equal(target.origin + target.pathname, "https://wa.me/306985868836");
    assert.match(message, lang === "el" ? /πληροφορίες/ : /information/);
    assert.ok(message.includes("LF-12 & 34"));
    assert.ok(message.endsWith(page));
  }
});

test("Fresh result pages don't inherit other scroll positions", () => {
  assert.equal(resultsPosition({ key: "fresh", state: null }), 0);
});
