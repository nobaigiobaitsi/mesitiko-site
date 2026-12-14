import { useEffect, useRef } from "react";
import { useAthensClock, useLoftLight } from "../lib/loftLight.js";
import { asset } from "../lib/assets.js";
import { MenuLink } from "./MenuLink.jsx";
import { site, menu } from "../data/site.js";
import { routes } from "../data/routes.js";
import { Icon } from "./Icon.jsx";
import { Newsletter } from "./Newsletter.jsx";

const athensClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Athens",
  hour: "2-digit",
  minute: "2-digit",
});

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
  const now = useAthensClock();
  const time = now === null ? "" : athensClock.format(now);
  return (
    <p className="leaf-footer-city">
      <span className="leaf-location-dot" aria-hidden="true" />
      {el ? "Αθήνα, Ελλάδα" : "Athens, Greece"}
      {time && <time dateTime={time}>{time}</time>}
    </p>
  );
}

function FooterLeaf() {
  const artwork = useRef(null);
  useEffect(() => {
    const node = artwork.current;
    if (
      !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    node.dataset.draw = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        // Reset only once the entire invitation is out of view.
        for (const entry of entries) {
          if (entry.intersectionRatio >= 0.12) node.dataset.draw = "active";
          else if (!entry.isIntersecting) node.dataset.draw = "waiting";
        }
      },
      { threshold: [0, 0.12] },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete node.dataset.draw;
    };
  }, []);
  return (
    <div className="leaf-footer-atmosphere" aria-hidden="true" ref={artwork}>
      <svg
        className="leaf-footer-leaf"
        viewBox="0 0 560 520"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        focusable="false"
      >
        <path pathLength="1" d="M24 509C49 259 144 69 536 9" />
        <path pathLength="1" d="M24 509C312 478 491 334 536 9" />
        <path pathLength="1" d="M24 509C152 266 334 187 536 9" />
      </svg>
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

function ContactInvite({ el }) {
  const whatsapp = site.socials.find((s) => s.key === "whatsapp");
  const light = useLoftLight();
  return (
    <div
      className="leaf-footer-invite"
      data-light={light.phase}
      data-light-changed={light.changed}
      style={light.style}
    >
      <FooterLeaf />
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
      </div>
    </div>
  );
}

export function Footer({ lang }) {
  const el = lang === "el";
  return (
    <footer className="site-footer leaf-footer">
      <ContactInvite el={el} />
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
