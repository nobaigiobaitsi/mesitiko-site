import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { createServer } from "vite";
import { properties } from "./fixtures/catalog.js";
import { fileURLToPath } from "node:url";
import { identifyRoute } from "../src/lib/routing.js";

let server, Property, PropertyCard, Header, Footer, Listings;
before(async () => {
  // Vite transpiles JSX for these server-side component regression checks;
  // middlewareMode does not start an HTTP listener.
  server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    resolve: {
      alias: [
        {
          find: "../data/properties.js",
          replacement: fileURLToPath(
            new URL("./fixtures/catalog.js", import.meta.url),
          ),
        },
        {
          find: "./properties.js",
          replacement: fileURLToPath(
            new URL("./fixtures/catalog.js", import.meta.url),
          ),
        },
      ],
    },
  });
  ({ Listings } = await server.ssrLoadModule("/src/pages/Listings.jsx"));
  ({ Property } = await server.ssrLoadModule("/src/pages/Property.jsx"));
  ({ PropertyCard } = await server.ssrLoadModule(
    "/src/components/PropertyCard.jsx",
  ));
  ({ Header } = await server.ssrLoadModule("/src/components/Header.jsx"));
  ({ Footer } = await server.ssrLoadModule("/src/components/Footer.jsx"));
});
after(async () => {
  await server?.close();
});

const render = (Component, props) =>
  renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location: "/" },
      createElement(Component, props),
    ),
  );

test("Phone card opens the full localized property, with all CRM facts and amenities intact", () => {
  for (const lang of ["el", "en"]) {
    const listing = structuredClone(properties[0]);
    Object.assign(listing.locales[lang], {
      features: ["Garden", "Pool"],
      description: "Full description from listing",
    });
    const card = render(PropertyCard, { property: listing, lang, phone: true });
    assert.ok(card.includes('class="lp-photo-link"'));
    assert.ok(card.includes(listing.locales[lang].path));
    const detail = render(Property, { property: listing, lang });
    for (const value of ["Garden", "Pool", "Full description from listing", "1985", "lpd-facts", "leaf-form-wrap--appointment"])
      assert.ok(detail.includes(value), value);
    assert.ok(!detail.includes('class="lp-contact"'));
    assert.ok(!render(PropertyCard, { property: listing, lang }).includes('class="lp-save"'));
  }
});

test("Editing the canonical room count changes both rendered components", () => {
  const edited = { ...properties[0], rooms: 4 };
  const card = render(PropertyCard, { property: edited, lang: "en" });
  const detail = render(Property, { property: edited, lang: "en" });
  assert.match(card, /<dt>Bedrooms<\/dt><dd>4<\/dd>/);
  assert.ok(detail.includes("<strong>4</strong>"));
  assert.doesNotMatch(card, /<dt>Bedrooms<\/dt><dd>3<\/dd>/);
  assert.equal((detail.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(detail, /<iframe[^>]+src="https:\/\/www.google.com\/maps\?/);
});

test("A rendered rental detail links back to rent and marks Rent active in the header", () => {
  const rental = { ...properties[0], transaction: "rent", price: 1200 };
  const route = identifyRoute(rental.locales.en.path, [rental]);
  const detail = render(Property, { property: rental, lang: "en" });
  const header = render(Header, route);
  assert.match(detail, /class="lpd-back" href="\/en\/rent\/"/);
  assert.ok(detail.includes(" / month"));
  assert.match(header, /<a[^>]*aria-current="page"[^>]*>Rent<\/a>/);
  assert.doesNotMatch(header, /<a[^>]*aria-current="page"[^>]*>Buy<\/a>/);
});

test("Listing cards expose photo controls, a count and a separate detail link in both languages", () => {
  for (const lang of ["el", "en"]) {
    const card = render(PropertyCard, { property: properties[0], lang });
    assert.match(card, /class="lpl-gallery-arrow lpl-gallery-prev"/);
    assert.match(card, /class="lpl-gallery-arrow lpl-gallery-next"/);
    assert.match(card, /aria-live="polite" aria-atomic="true"/);
    assert.ok(card.includes(properties[0].cover));
    assert.match(card, /class="lpl-card-facts"/);
    assert.match(card, /class="lpl-cta" href=/);
    assert.doesNotMatch(card, /<a[^>]*class="lpl-photo/);
  }
});

test("Single-photo cards omit gallery controls and plot facts use land measurements", () => {
  const plot = properties.find((property) => property.type === "oikopedo");
  const single = {
    ...plot,
    photos: [plot.photos[0]],
    cover: plot.photos[0].src,
  };
  const card = render(PropertyCard, { property: single, lang: "en" });
  assert.doesNotMatch(card, /class="lpl-gallery-arrow/);
  assert.doesNotMatch(card, /<dt>Bedrooms/);
  assert.match(card, /5,060 m²/);
  assert.match(card, /<dt>[^<]+<\/dt><dd>65 m<\/dd>/);
});

test("The newsletter renders natively in both languages with required, unchecked consent", () => {
  for (const lang of ["el", "en"]) {
    const footer = render(Footer, { lang });
    assert.doesNotMatch(footer, /<iframe/);
    assert.match(
      footer,
      /<form[^>]+action="https:\/\/8d2b83f8\.sibforms\.com\/serve\//,
    );
    const email = footer.match(/<input\b[^>]*name="EMAIL"[^>]*>/)[0];
    const consent = footer.match(/<input\b[^>]*name="OPT_IN"[^>]*>/)[0];
    assert.match(email, /type="email"/);
    assert.match(email, /required=""/);
    assert.match(consent, /type="checkbox"/);
    assert.match(consent, /required=""/);
    assert.match(consent, /value="1"/);
    assert.doesNotMatch(consent, /checked/);
    assert.match(footer, /name="email_address_check"/);
    assert.match(footer, /<details class="leaf-newsletter-details">/);
    assert.ok(
      footer.includes(
        lang === "el"
          ? "Πώς χρησιμοποιούμε το email σας"
          : "How we use your email",
      ),
    );
    assert.ok(
      footer.includes(
        lang === "el"
          ? 'href="/privacy-policy/"'
          : 'href="/en/privacy-policy-2/"',
      ),
    );
    assert.match(footer, /aria-live="polite" aria-atomic="true"/);
  }
});

test("Missing or invalid property maps never embed the site itself", () => {
  for (const mapUrl of [
    undefined,
    "",
    "&hl=el",
    "/",
    "https://example.com/maps",
  ]) {
    const property = { ...properties[0], mapUrl };
    const detail = render(Property, { property, lang: "el" });
    assert.doesNotMatch(detail, /<iframe/);
    assert.ok(
      detail.includes(
        property.locales.el.location || property.locales.el.address,
      ),
    );
  }
});

test("A bilingual neighbourhood circle replaces any old pin and precedes the disclaimer", () => {
  for (const lang of ["el", "en"]) {
    const property = structuredClone(properties[0]);
    property.mapArea = { lat: 38.0373, lng: 23.8021, radius: 300 };
    property.locales[lang].features = ["Balcony"];
    const html = render(Property, { property, lang });
    assert.equal(html.split('class="leaf-area-surface"').length, 2);
    assert.ok(
      html.includes(lang === "el" ? "Ο κύκλος δείχνει" : "The circle shows"),
    );
    assert.ok(html.indexOf("lpd-features") < html.indexOf("leaf-area-surface"));
    assert.ok(
      html.indexOf("leaf-area-surface") < html.indexOf("lpd-disclaimer"),
    );
    assert.doesNotMatch(html, /<iframe|www.google.com\/maps/);
    for (const mapArea of [
      null,
      { lat: 90, lng: 23, radius: 300 },
      { lat: 38, lng: 23, radius: 1 },
    ]) {
      const hidden = render(Property, {
        property: { ...property, mapArea },
        lang,
      });
      assert.doesNotMatch(hidden, /<iframe|leaf-area-surface|lpd-area-note/);
      assert.match(hidden, /lpd-disclaimer/);
    }
  }
});

test("Public descriptions retain spacing safely and empty amenities are hidden", () => {
  for (const lang of ["el", "en"]) {
    const property = structuredClone(properties[0]);
    property.locales[lang].description =
      "First  line\n\nSecond paragraph\n<script>alert(1)</script>";
    property.locales[lang].features = ["Parking", "Balcony"];
    const detail = render(Property, { property, lang });
    assert.match(
      detail,
      /class="lpd-description">First {2}line\n\nSecond paragraph\n&lt;script&gt;/,
    );
    assert.match(detail, /<li>Parking<\/li><li>Balcony<\/li>/);
    property.locales[lang].features = [];
    const empty = render(Property, { property, lang });
    assert.doesNotMatch(
      empty,
      /lpd-features|Features &amp; Amenities|Χαρακτηριστικά &amp; Παροχές/,
    );
  }
});

test("Property back link restores the listing search and rejects unrelated return paths", () => {
  const property = properties[0];
  for (const [listingReturn, expected] of [
    [
      "/en/buy-2/?area=ekali&maxPrice=600000",
      "/en/buy-2/?area=ekali&amp;maxPrice=600000",
    ],
    ["https://example.com", "/en/buy-2/"],
  ]) {
    const html = renderToStaticMarkup(
      createElement(
        StaticRouter,
        {
          location: {
            pathname: property.locales.en.path,
            state: { listingReturn },
          },
        },
        createElement(Property, { property, lang: "en" }),
      ),
    );
    assert.ok(html.includes(`class="lpd-back" href="${expected}"`));
  }
});

test("Encoded Greek listing URLs preserve filters in the detail back link", () => {
  const property = properties[0];
  const listingReturn = "/%CE%B1%CE%B3%CE%BF%CF%81%CE%AC/?area=ekali";
  const html = renderToStaticMarkup(
    createElement(
      StaticRouter,
      {
        location: {
          pathname: property.locales.el.path,
          state: { listingReturn },
        },
      },
      createElement(Property, { property, lang: "el" }),
    ),
  );
  assert.ok(html.includes(`class="lpd-back" href="${listingReturn}"`));
});

test("Catalogue prerenders usable bilingual search, listings and rental empty state", () => {
  for (const lang of ["el", "en"]) {
    const buy = render(Listings, { lang, transaction: "buy" });
    assert.ok(buy.includes(lang === "el" ? "ακίνητα" : "properties"));
    assert.ok(buy.includes('type="number"'));
    assert.ok(buy.includes(properties[0].locales[lang].path));
    const rent = render(Listings, { lang, transaction: "rent" });
    assert.ok(
      rent.includes(
        lang === "el" ? "Δεν βρέθηκε ακίνητο" : "No properties match",
      ),
    );
  }
});
