import { useEffect, useRef, useState } from "react";
import { asset } from "../lib/assets.js";
import { MenuLink } from "./MenuLink.jsx";
import { site, menu } from "../data/site.js";
import { routes } from "../data/routes.js";
import { Icon } from "./Icon.jsx";
import { Newsletter } from "./Newsletter.jsx";

const rooms = [
  { image: "sell_image", el: "Δίπλα στο τζάκι", en: "By the fire" },
  { image: "living_room_image", el: "Θέα στην πόλη", en: "City view" },
  { image: "hero_image", el: "Το loft", en: "The loft" },
];

function Arrow({ direction }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        transform={`rotate(${direction} 12 12)`}
        d="M3 12h17m-7-7 7 7-7 7"
      />
    </svg>
  );
}

function AthensTime({ el }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Athens",
      hour: "2-digit",
      minute: "2-digit",
    });
    let timer;
    function tick() {
      const now = new Date();
      setTime(clock.format(now));
      timer = window.setTimeout(tick, 60000 - (now.getTime() % 60000));
    }
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <p className="leaf-footer-city">
      <span className="leaf-location-dot" aria-hidden="true" />
      {el ? "Αθήνα, Ελλάδα" : "Athens, Greece"}
      {time && <time dateTime={time}>{time}</time>}
    </p>
  );
}

function Rooms({ lang }) {
  const el = lang === "el";
  const [current, setCurrent] = useState(0);
  const [requested, setRequested] = useState(null);
  const images = useRef([]);
  const touch = useRef(null);

  function change(step) {
    const index = ((requested ?? current) + step + rooms.length) % rooms.length;
    setRequested(index);
    // Keep the previous photo visible until the chosen one is ready.
    if (images.current[index]?.naturalWidth) setCurrent(index);
  }

  function swipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.clientX;
    if (
      Math.abs(distance) >
      Math.max(42, Math.abs(end.clientY - start.clientY) * 1.5)
    ) {
      change(distance < 0 ? 1 : -1);
    }
  }

  return (
    <div
      className="leaf-rooms"
      role="group"
      aria-label={el ? "Φωτογραφίες χώρων" : "Room photos"}
    >
      <div
        className="leaf-rooms-photos"
        aria-hidden="true"
        onTouchStart={(event) => {
          touch.current = event.touches.length === 1 ? event.touches[0] : null;
        }}
        onTouchEnd={swipe}
        onTouchCancel={() => {
          touch.current = null;
        }}
      >
        {/* Only the cover is needed before the first swipe or button press. */}
        {rooms
          .slice(0, requested === null ? 1 : rooms.length)
          .map(({ image }, index) => (
            <img
              key={image}
              ref={(node) => {
                images.current[index] = node;
              }}
              src={asset(`assets/${image}.webp`)}
              alt=""
              loading={index === requested ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={index === requested ? "auto" : "low"}
              data-active={index === current}
              onLoad={() => {
                if (index === requested) setCurrent(index);
              }}
            />
          ))}
      </div>
      <div
        className="leaf-rooms-controls"
        aria-busy={requested !== null && requested !== current}
      >
        <span
          className="leaf-rooms-count"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="leaf-visually-hidden">
            {rooms[current][lang]} ·{" "}
          </span>
          {String(current + 1).padStart(2, "0")}
          <span className="leaf-rooms-track" aria-hidden="true">
            <span
              style={{
                transform: `translateX(${current * 100}%)`,
                width: `${100 / rooms.length}%`,
              }}
            />
          </span>
          <span className="leaf-visually-hidden"> / </span>
          {String(rooms.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label={el ? "Προηγούμενη φωτογραφία" : "Previous photo"}
          onClick={() => change(-1)}
        >
          <Arrow direction={180} />
        </button>
        <button
          type="button"
          aria-label={el ? "Επόμενη φωτογραφία" : "Next photo"}
          onClick={() => change(1)}
        >
          <Arrow direction={0} />
        </button>
      </div>
    </div>
  );
}

function backToTop() {
  document
    .querySelector(".leaf-header .leaf-brand")
    ?.focus({ preventScroll: true });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
}

export function Footer({ lang }) {
  const el = lang === "el";
  const whatsapp = site.socials.find((s) => s.key === "whatsapp");

  return (
    <footer className="site-footer leaf-footer">
      <div className="leaf-footer-invite">
        <div className="leaf-footer-inner">
          <div className="leaf-footer-contact-block">
            <AthensTime el={el} />
            <h2>
              {el ? "Ας " : "Let’s "}
              <em>{el ? "μιλήσουμε." : "talk."}</em>
            </h2>
            <div className="leaf-footer-actions">
              <a className="leaf-footer-call" href={site.phoneHref}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.1 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
                </svg>
                {site.phone}
              </a>
              {whatsapp && (
                <a
                  className="leaf-footer-chat"
                  href={whatsapp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name={whatsapp.key} />
                  {whatsapp.name}
                </a>
              )}
            </div>
            <a className="leaf-footer-mail" href={`mailto:${site.email}`}>
              {site.email}
              <Arrow direction={-45} />
            </a>
          </div>
          <Rooms lang={lang} />
        </div>
      </div>
      <div className="leaf-footer-inner">
        <div className="leaf-footer-grid">
          <div className="leaf-footer-brand-block">
            <MenuLink
              className="leaf-brand leaf-brand-footer"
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
            <p className="leaf-footer-description">
              {el
                ? "Ακίνητα με προοπτική.\nΣυνεργασίες με αξία."
                : "Properties with potential.\nPartnerships that matter."}
            </p>
            <ul
              className="leaf-footer-socials"
              aria-label={el ? "Κοινωνικά δίκτυα" : "Social media"}
            >
              {site.socials.map((social) => (
                <li key={social.key}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    title={social.name}
                  >
                    <Icon name={social.key} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="leaf-footer-menu-block">
            <h3 className="leaf-footer-heading">
              {el ? "Ανακαλύψτε" : "Discover"}
            </h3>
            <nav
              className="leaf-footer-navigation"
              aria-label={el ? "Μενού υποσέλιδου" : "Footer menu"}
            >
              <ul>
                {menu.map((item) => (
                  <li key={item.key}>
                    <MenuLink to={routes[item.key][lang]}>
                      {item[lang]}
                    </MenuLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="leaf-footer-newsletter-block">
            <h3 className="leaf-footer-heading">
              {el ? "Τα νέα της LEAF" : "LEAF newsletter"}
            </h3>
            <p className="leaf-footer-newsletter-intro">
              {el
                ? "Νέα ακίνητα και ιδέες για τον χώρο σας."
                : "New properties and ideas for your space."}
            </p>
            <Newsletter lang={lang} />
          </div>
        </div>
        <div className="leaf-footer-bottom">
          <div className="leaf-footer-legal">
            <p>© {new Date().getFullYear()} LEAF PROPERTIES.</p>
            <a href={asset("municipalities-sources.txt")}>
              {el ? "Πηγή γεωγραφικών δεδομένων" : "Geographic data source"}
            </a>
            <MenuLink to={routes.privacy[lang]}>
              {el ? "Πολιτική Απορρήτου" : "Privacy Policy"}
            </MenuLink>
          </div>
          <button type="button" className="leaf-footer-top" onClick={backToTop}>
            {el ? "Στην κορυφή" : "Back to top"}
            <span>
              <Arrow direction={-90} />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
