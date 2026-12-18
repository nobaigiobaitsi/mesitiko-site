import { useState } from "react";
import { Link } from "react-router-dom";
import { properties } from "../data/properties.js";
import { routes } from "../data/routes.js";
import { formatPrice } from "../lib/listings.js";
import { asset } from "../lib/assets.js";
import { useFavorites, toggleFavorite } from "../lib/favorites.js";
import { PhoneSheet } from "./PhoneSheet.jsx";

function Heart() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M12 21 3.9 13A5.9 5.9 0 0 1 12 4.5a5.9 5.9 0 0 1 8.1 8.5Z" />
    </svg>
  );
}

export function SaveProperty({ property, lang }) {
  const saved = useFavorites().has(property.id);
  return (
    <button
      type="button"
      className="lp-save"
      aria-pressed={saved}
      aria-label={`${lang === "el" ? "Στα αγαπημένα" : "Save to favourites"} · ${property.locales[lang].cardTitle}`}
      onClick={() => toggleFavorite(property.id)}
    >
      <Heart />
    </button>
  );
}

export function PhoneFavorites({ lang, onOpen, showLabel = false }) {
  const [open, setOpen] = useState(false);
  const saved = useFavorites();
  const el = lang === "el";
  const title = el ? "Αγαπημένα" : "Favourites";
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className="lp-saved"
        aria-label={`${title} (${saved.size})`}
        aria-haspopup="dialog"
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
      >
        <Heart />
        {showLabel && title}
        {saved.size > 0 && <span>{saved.size}</span>}
      </button>
      {open && (
        <PhoneSheet title={title} lang={lang} onDismiss={close}>
          <div className="lp-saved-list">
            {!saved.size && (
              <>
                <p>
                  {el
                    ? "Πατήστε την καρδιά σε ένα ακίνητο για να το βρείτε εδώ."
                    : "Tap the heart on a property to find it here."}
                </p>
                <Link
                  className="leaf-button"
                  to={routes.buy[lang]}
                  onClick={close}
                >
                  {el ? "Δείτε ακίνητα" : "Browse properties"}
                </Link>
              </>
            )}
            {properties
              .filter((p) => saved.has(p.id))
              .map((p) => (
                <div className="lp-saved-row" key={p.id}>
                  <Link to={p.locales[lang].path} onClick={close}>
                    <img src={asset(p.cover)} alt="" loading="lazy" />
                    <span>
                      {p.locales[lang].cardTitle}
                      <strong>
                        {formatPrice(p.price, lang)}
                        {p.transaction === "rent" &&
                          (el ? " / μήνα" : " / month")}
                      </strong>
                    </span>
                  </Link>
                  <SaveProperty property={p} lang={lang} />
                </div>
              ))}
          </div>
        </PhoneSheet>
      )}
    </>
  );
}
