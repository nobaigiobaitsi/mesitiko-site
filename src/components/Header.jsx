import { useId, useRef, useState } from "react";
import { MenuLink } from "./MenuLink.jsx";
import { menu } from "../data/site.js";
import { routes } from "../data/routes.js";
import { asset } from "../lib/assets.js";
import { useLoftLight } from "../lib/loftLight.js";
import { usePhone } from "../lib/phone.js";
import { PhoneFavorites } from "./PhoneFavorites.jsx";

function HeaderBackdrop() {
  const light = useLoftLight();
  return (
    <div
      className="leaf-header-sky"
      data-light={light.phase}
      data-light-changed={light.changed}
      style={light.style}
      aria-hidden="true"
    >
      <div className="leaf-loft-frame">
        <div className="leaf-loft-room">
          <img
            alt=""
            src={asset("assets/hero_image.webp")}
            width="1600"
            height="893"
            fetchPriority="low"
            decoding="async"
          />
          <div className="leaf-loft-dusk" />
          <div className="leaf-loft-sun" />
        </div>
      </div>
    </div>
  );
}

export function Header({ lang, pageKey, activePage = pageKey }) {
  const paired = routes[pageKey] || routes.home;
  const phone = usePhone();
  const other = lang === "el" ? "en" : "el";
  const [open, setOpen] = useState(false);
  const navigationId = useId();
  const toggle = useRef(null);
  const el = lang === "el";
  function reflect(event) {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const row = event.currentTarget;
    const bounds = row.getBoundingClientRect();
    row.style.setProperty(
      "--reflection",
      ((100 * (event.clientX - bounds.left)) / bounds.width).toFixed(1) + "%",
    );
  }
  function handleKeyDown(event) {
    if (event.key === "Escape" && open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }
  return (
    <header
      className="site-header leaf-header"
      data-home={pageKey === "home"}
      onKeyDown={handleKeyDown}
    >
      {pageKey !== "home" && <HeaderBackdrop />}
      <div className="leaf-topbar">
        <div className="leaf-topbar-inner">
          <p className="leaf-topbar-location">
            <span className="leaf-location-dot" aria-hidden="true" />
            <span className="leaf-topbar-name">
              PROPERTIES &amp; PARTNERS<span aria-hidden="true"> / </span>
            </span>
            ATHENS
          </p>
          <nav
            className="leaf-language-nav"
            aria-label={el ? "Επιλέξτε μια γλώσσα" : "Choose a language"}
          >
            {["el", "en"].map((code) => (
              <MenuLink
                key={code}
                to={paired[code]}
                lang={code}
                hrefLang={code}
                className={code === lang ? "is-current" : ""}
                aria-current={code === lang ? "true" : undefined}
              >
                {code === "el" ? "Ελληνικά" : "English"}
              </MenuLink>
            ))}
          </nav>
        </div>
      </div>
      <div
        className="leaf-header-row"
        onPointerMove={reflect}
        onPointerLeave={(event) =>
          event.currentTarget.style.removeProperty("--reflection")
        }
      >
        <div className="leaf-header-inner">
          <MenuLink
            className="leaf-brand"
            to={routes.home[lang]}
            aria-label="LEAF"
          >
            <span className="leaf-brand-word">
              LEAF
              <span className="logo-leaf-icon" aria-hidden="true" />
            </span>
            <span className="leaf-brand-caption">
              PROPERTIES &amp; PARTNERS
            </span>
          </MenuLink>
          {phone && (
            <>
              <MenuLink className="lp-language" to={paired[other]} lang={other} hrefLang={other}
                aria-label={el ? "English" : "Ελληνικά"}>{el ? "EN" : "ΕΛ"}</MenuLink>
              {pageKey.startsWith("property-") && (
                <PhoneFavorites lang={lang} onOpen={() => setOpen(false)} />
              )}
            </>
          )}
          <button
            ref={toggle}
            type="button"
            className="leaf-menu-toggle"
            aria-expanded={open}
            aria-controls={navigationId}
            aria-label={
              open
                ? el
                  ? "Κλείσιμο μενού"
                  : "Close menu"
                : el
                  ? "Άνοιγμα μενού"
                  : "Open menu"
            }
            onClick={() => setOpen(!open)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {open ? (
                <path d="m6 6 12 12M18 6 6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
          <nav
            id={navigationId}
            className={`leaf-header-nav ${open ? "is-open" : ""}`}
            aria-label={el ? "Κεντρικό μενού" : "Main menu"}
          >
            <ul>
              {menu.map((item) => (
                <li key={item.key}>
                  <MenuLink
                    to={routes[item.key][lang]}
                    className={
                      item.key === "contact" ? "leaf-header-contact" : undefined
                    }
                    aria-current={item.key === activePage ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {item[lang]}
                    {item.key === "contact" && (
                      <span aria-hidden="true">↗</span>
                    )}
                  </MenuLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
