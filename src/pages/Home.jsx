import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { menu } from "../data/site.js";
import { routes } from "../data/routes.js";
import { content } from "../content/index.js";
import { asset } from "../lib/assets.js";
import { useLoftLight } from "../lib/loftLight.js";
import { identifyRoute, normalizePath } from "../lib/routing.js";
import "../styles/home-loft.css";
import { usePhone } from "../lib/phone.js";
import { PhoneLoft } from "../components/PhoneLoft.jsx";

// Coordinates belong to the uncropped loft photo, in both languages.
const spots = {
  buy: { "--x": "28.8%", "--y": "52.6%" },
  rent: { "--x": "66.3%", "--y": "74.1%" },
  sell: { "--x": "46.5%", "--y": "65.4%" },
};
const actions = menu.filter(({ key }) => Object.hasOwn(spots, key));
const fallbackMs = 420;
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Keep the departure point for one trip in this document only. No router
// state, storage or extra history entries are needed for the return.
let returnSpot = null;

// Where available, use the actual previous section, including after switching
// categories, viewing a property, or going Back and Forward more than once.
function sitePath({ pathname, hash }) {
  if (hash.startsWith("#/")) return normalizePath(hash.slice(1).split("?")[0]);
  return normalizePath(pathname.slice(import.meta.env.BASE_URL.length - 1));
}

function trackHomeEntry({ from }) {
  if (!from?.url) return;
  const path = sitePath(window.location);
  if (path !== routes.home.el && path !== routes.home.en) return;
  const { activePage } = identifyRoute(sitePath(new URL(from.url)));
  returnSpot = Object.hasOwn(spots, activePage) ? activePage : null;
}

if (typeof window !== "undefined" && window.navigation) {
  window.navigation.addEventListener("currententrychange", trackHomeEntry);
  import.meta.hot?.dispose(() =>
    window.navigation.removeEventListener("currententrychange", trackHomeEntry),
  );
}

const lightModes = [
  {
    key: "auto",
    el: "Αυτόματο",
    en: "Auto",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6.5V12l3.5 2" />
      </>
    ),
  },
  {
    key: "day",
    el: "Ημέρα",
    en: "Day",
    icon: (
      <>
        <circle cx="12" cy="12" r="4.3" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5" />
      </>
    ),
  },
  {
    key: "evening",
    el: "Βράδυ",
    en: "Evening",
    icon: <path d="M21 13A9 9 0 1 1 11 3a7.1 7.1 0 0 0 10 10Z" />,
  },
];

function Lighting({ lang, light }) {
  const greek = lang === "el";
  const autoLabel = greek
    ? "Αυτόματο με βάση την ανατολή και τη δύση στην Αθήνα"
    : "Automatic, based on sunrise and sunset in Athens";
  return (
    <div
      className="leaf-loft-light"
      role="group"
      aria-label={greek ? "Φωτισμός χώρου" : "Loft lighting"}
    >
      {lightModes.map(({ key, icon, [lang]: label }) => (
        <button
          key={key}
          type="button"
          data-mode={key}
          aria-pressed={light.mode === key}
          title={key === "auto" ? autoLabel : undefined}
          aria-label={key === "auto" ? autoLabel : undefined}
          onClick={() => light.choose(key)}
        >
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {icon}
          </svg>
          {label}
        </button>
      ))}
    </div>
  );
}

function Loft({ lang, t }) {
  const navigate = useNavigate();
  const room = useRef(null);
  const afterCommit = useRef(null);
  const light = useLoftLight();
  const [highlight, setHighlight] = useState(null);
  const [fallbackTarget, setFallbackTarget] = useState(null);
  const [returning, setReturning] = useState(null);

  useLayoutEffect(() => {
    const spot = returnSpot;
    returnSpot = null;
    if (spot && !reducedMotion()) setReturning(spot);
  }, []);

  // BrowserRouter may commit on a later frame. Keep the old snapshot until
  // React has replaced the loft, so the two snapshots are never identical.
  useEffect(() => () => afterCommit.current?.(), []);

  useEffect(() => {
    if (!fallbackTarget) return;
    const timer = window.setTimeout(() => {
      returnSpot = fallbackTarget;
      navigate(routes[fallbackTarget][lang]);
    }, fallbackMs);
    return () => window.clearTimeout(timer);
  }, [fallbackTarget, lang, navigate]);

  function crossfade(link, key) {
    const root = document.documentElement;
    const pin = link.querySelector("i").getBoundingClientRect();
    root.style.setProperty(
      "--leaf-focus",
      `${pin.left + pin.width / 2}px ${pin.bottom}px`,
    );
    root.dataset.leafFlight = key;
    function clear() {
      root.removeAttribute("data-leaf-flight");
      root.style.removeProperty("--leaf-focus");
    }
    function openPage() {
      returnSpot = key;
      navigate(routes[key][lang]);
    }

    try {
      const transition = document.startViewTransition(() => {
        if (!link.isConnected) return;
        return new Promise((resolve) => {
          // Don't block painting if navigation has been interrupted.
          const guard = window.setTimeout(resolve, 750);
          afterCommit.current = () => {
            window.clearTimeout(guard);
            resolve();
          };
          openPage();
        });
      });
      transition.finished.then(clear, clear);
    } catch {
      clear();
      openPage();
    }
  }

  function enter(event, key) {
    // Keep ordinary links for new tabs, keyboard shortcuts and reduced motion.
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      reducedMotion()
    )
      return;
    event.preventDefault();
    if (document.documentElement.hasAttribute("data-leaf-flight")) return;
    setReturning(null);
    if (typeof document.startViewTransition === "function") {
      crossfade(event.currentTarget, key);
    } else {
      setFallbackTarget(key);
    }
  }

  function pan(event) {
    if (event.pointerType !== "mouse" || fallbackTarget || reducedMotion())
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    // The room and the three markers respond at different depths.
    const x = (2 * (event.clientX - bounds.left)) / bounds.width - 1;
    const y = (2 * (event.clientY - bounds.top)) / bounds.height - 1;
    room.current.style.setProperty("--look-x", x.toFixed(3));
    room.current.style.setProperty("--look-y", y.toFixed(3));
  }

  function center() {
    room.current.style.removeProperty("--look-x");
    room.current.style.removeProperty("--look-y");
  }

  return (
    <section
      className="leaf-loft"
      aria-labelledby="home-heading"
      data-light={light.phase}
      data-light-changed={light.changed}
      data-entering={fallbackTarget || undefined}
      data-returning={returning || undefined}
      style={{
        "--travel": fallbackMs + "ms",
        ...light.style,
        ...spots[fallbackTarget || returning],
      }}
      onPointerMove={pan}
      onPointerLeave={center}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setFallbackTarget(null);
          setReturning(null);
        }
      }}
    >
      <h1 id="home-heading" className="leaf-visually-hidden">
        {t.heading}
      </h1>
      <div className="leaf-loft-frame">
        <div className="leaf-loft-room" ref={room}>
          <div
            className="leaf-loft-photo"
            aria-hidden="true"
            onAnimationEnd={(event) => {
              if (event.animationName === "leaf-pull-back") setReturning(null);
            }}
          >
            <img
              src={asset("assets/hero_image.webp")}
              alt=""
              width="1600"
              height="893"
              fetchPriority="high"
            />
            <div className="leaf-loft-dusk" />
            <div className="leaf-loft-sun" />
            <div className="leaf-loft-lights" />
          </div>
          <nav
            className="leaf-loft-pins"
            aria-label={t.navLabel}
            style={spots[highlight]}
          >
            {actions.map(({ key, [lang]: label }) => (
              <Link
                key={key}
                to={routes[key][lang]}
                style={spots[key]}
                data-spot={key}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setHighlight(key);
                }}
                onFocus={() => setHighlight(key)}
                onClick={(event) => enter(event, key)}
              >
                <span>
                  {label} <span aria-hidden="true">↗</span>
                </span>
                <i aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="leaf-loft-caption">
        <p>
          {t.tagline.lead} <em>{t.tagline.accent}</em>
        </p>
        {light.mode && <Lighting lang={lang} light={light} />}
      </div>
    </section>
  );
}

export function Home({ lang }) {
  const t = content[lang].home;
  const phone = usePhone();
  return (
    <>
      {phone ? <PhoneLoft lang={lang} t={t} /> : <Loft lang={lang} t={t} />}
      <section className="leaf-home-about" aria-labelledby="home-about-heading">
        <div className="leaf-home-about-inner">
          <header className="leaf-home-about-heading">
            <p className="leaf-home-about-label">{t.about.label}</p>
            <h2 id="home-about-heading">{t.about.title}</h2>
          </header>
          <div className="leaf-home-about-copy">
            {t.about.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
