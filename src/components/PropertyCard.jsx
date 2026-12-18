import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { routes } from "../data/routes.js";
import { asset } from "../lib/assets.js";
import { rememberResults } from "../lib/phone.js";
import { SaveProperty } from "./PhoneFavorites.jsx";
import { formatPrice, propertyFacts, propertyStatus } from "../lib/listings.js";

export function PropertyCard({ property, lang, phone = false }) {
  const el = lang === "el";
  const location = useLocation();
  const returnState = {
    listingReturn: `${location.pathname}${location.search}`,
    ...(phone && { resultsKey: location.key }),
  };
  const localized = property.locales[lang];
  const photos = [
    { src: property.cover, alt: { [lang]: localized.cardTitle } },
    ...property.photos.filter((photo) => photo.src !== property.cover),
  ];
  const [photoIndex, setPhotoIndex] = useState(0);
  const touchStart = useRef(null);
  const swiped = useRef(false);
  const pendingDirection = useRef(0);
  const index = photoIndex % photos.length;
  function move(direction) {
    if (phone && photos.length > 1) pendingDirection.current = direction;
    setPhotoIndex((old) => (old + direction + photos.length) % photos.length);
  }
  function settle(event) {
    const direction = pendingDirection.current;
    pendingDirection.current = 0;
    if (!direction || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.currentTarget.animate?.(
      [
        { transform: `translateX(${direction * 1.1}%) scale(1.026)` },
        { transform: "none" },
      ],
      { duration: 240, easing: "cubic-bezier(.22,.7,.25,1)" },
    );
  }
  const facts = propertyFacts(property, lang).filter((fact) =>
    (property.type === "oikopedo"
      ? ["sqm", "frontage", "seaDistance"]
      : ["sqm", "rooms", "bathrooms"]
    ).includes(fact.key),
  );
  return (
    <article className="lpl-card" id={phone ? "lp-result-" + property.id : undefined}
      onClickCapture={phone ? event => {
        if (event.target.closest("a")) rememberResults(location.key);
      } : undefined}>
      <div
        className="lpl-photo lpl-card-gallery"
        role="group"
        aria-label={`${el ? "Φωτογραφίες" : "Photos"}: ${localized.cardTitle} — ${property.reference || property.id}`}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        onTouchStart={(event) => {
          swiped.current = event.touches.length !== 1;
          touchStart.current =
            event.touches.length === 1 ? event.touches[0] : null;
        }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const distance = event.changedTouches[0].clientX - touchStart.current.clientX;
          const vertical = event.changedTouches[0].clientY - touchStart.current.clientY;
          touchStart.current = null;
          swiped.current = Math.max(Math.abs(distance), Math.abs(vertical)) > 12;
          if (Math.abs(distance) > 45 && (!phone || Math.abs(distance) > Math.abs(vertical))) move(distance < 0 ? 1 : -1);
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
      >
        <img
          src={asset(photos[index].src)}
          alt={photos[index].alt[lang] || localized.cardTitle}
          loading="lazy"
          decoding="async"
          onLoad={phone ? settle : undefined}
        />
        {phone && (
          <>
            <Link className="lp-photo-link" to={localized.path} state={returnState}
              aria-label={localized.cardTitle} onClick={event => {
                if (swiped.current && event.detail) event.preventDefault();
                swiped.current = false;
              }} />
            <SaveProperty property={property} lang={lang} />
          </>
        )}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className="lpl-gallery-arrow lpl-gallery-prev"
              onClick={() => move(-1)}
              aria-label={el ? "Προηγούμενη φωτογραφία" : "Previous photo"}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m14 6-6 6 6 6" />
              </svg>
            </button>
            <button
              type="button"
              className="lpl-gallery-arrow lpl-gallery-next"
              onClick={() => move(1)}
              aria-label={el ? "Επόμενη φωτογραφία" : "Next photo"}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m10 6 6 6-6 6" />
              </svg>
            </button>
            <span
              className="lpl-gallery-count"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="lpl-sr-only">
                {el ? "Φωτογραφία" : "Photo"}{" "}
              </span>
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      <div className="lpl-card-body">
        <div className="lpl-card-top">
          <span className="lpl-price">
            {formatPrice(property.price, lang)}
            {property.transaction === "rent" && (
              <small>{el ? " / μήνα" : " / month"}</small>
            )}
          </span>
          <span
            className="lpl-badge"
            data-closed={["sold", "rented"].includes(property.status)}
          >
            {propertyStatus(property, lang)}
          </span>
        </div>
        <p className="lpl-reference">
          {el ? "Κωδικός" : "Reference"}: {property.reference || property.id}
        </p>
        <h2>
          <Link
            to={routes[`property-${property.id}`][lang]}
            state={returnState}
          >
            {localized.cardTitle}
          </Link>
        </h2>
        {localized.cardAddress && <p className="lpl-address">{localized.cardAddress}</p>}
        <dl className="lpl-card-facts">
          {facts.map((fact) => (
            <div key={fact.key}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <Link
          className="lpl-cta"
          to={routes[`property-${property.id}`][lang]}
          state={returnState}
        >
          {el ? "Δείτε το ακίνητο →" : "View property →"}
        </Link>
      </div>
    </article>
  );
}
