import { site } from "../data/site.js";
import { absoluteUrl } from "../lib/urls.js";
import { whatsappLink } from "../lib/phone.js";
import { Icon } from "./Icon.jsx";

export function PhoneContact({ property, lang }) {
  const el = lang === "el";
  const url = absoluteUrl(
    property.locales[lang].path,
    import.meta.env.VITE_SITE_URL || "https://leafproperties.gr",
    import.meta.env.BASE_URL,
  );
  const whatsapp = site.socials.find((link) => link.key === "whatsapp");
  function visit() {
    const form = document.querySelector(
      ".lpd-agent-card .leaf-form-wrap--appointment form",
    );
    if (!form) return;
    form.setAttribute("tabindex", "-1");
    form.focus({ preventScroll: true });
    form.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <nav
      className="lp-contact"
      aria-label={el ? "Επικοινωνία για το ακίνητο" : "Property enquiries"}
    >
      <a href={site.phoneHref} aria-label={el ? "Κλήση" : "Call"}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 4Q3 2 6 2h2l2 6-3 2q2 5 7 7l2-3 6 2v3q0 3-4 2Q5 19 3 4Z" />
        </svg>
      </a>
      {whatsapp && (
        <a
          href={whatsappLink(
            whatsapp.url,
            property.reference || property.id,
            url,
            lang,
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="whatsapp" width="18" height="18" />
          WhatsApp
        </a>
      )}
      <button type="button" onClick={visit}>
        {el ? "Ζητώ επίσκεψη" : "Book a viewing"}
      </button>
    </nav>
  );
}
