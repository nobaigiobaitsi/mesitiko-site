import { Link, useLocation } from "react-router-dom";
import { routes } from "../data/routes.js";
import { listingViews } from "../lib/phone.js";
import { PhoneFavorites } from "./PhoneFavorites.jsx";

const icons = {
  list: "M3 5h4v4H3zM3 15h4v4H3zM11 5h10M11 9h6m-6 6h10m-10 4h6",
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
  contact: "M3 4Q3 2 6 2h2l2 6-3 2q2 5 7 7l2-3 6 2v3q0 3-4 2Q5 19 3 4Z",
};

export function PhoneDock({ lang, pageKey }) {
  const { search } = useLocation();
  const el = lang === "el";
  const { list, map, active } = listingViews(pageKey, lang, search);

  function item(key, to, label) {
    const current = active === key;
    const samePage =
      current || (key !== "contact" && (active === "list" || active === "map"));
    return (
      <Link
        to={to}
        aria-current={current ? "page" : undefined}
        replace={samePage}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
          if (current) event.preventDefault();
          // A query-only change doesn't reset the results scroll position.
          if (samePage) window.scrollTo(0, 0);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={icons[key]} />
        </svg>
        {label}
      </Link>
    );
  }
  return (
    <nav
      className="lp-dock"
      aria-label={el ? "Γρήγορη πλοήγηση" : "Quick navigation"}
    >
      {item("list", list, el ? "Ακίνητα" : "Properties")}
      {item("map", map, el ? "Χάρτης" : "Map")}
      <PhoneFavorites lang={lang} showLabel />
      {item("contact", routes.contact[lang], el ? "Επικοινωνία" : "Contact")}
    </nav>
  );
}
