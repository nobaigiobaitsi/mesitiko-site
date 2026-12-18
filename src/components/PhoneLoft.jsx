import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { routes } from "../data/routes.js";
import { asset } from "../lib/assets.js";
import { useAthensClock } from "../lib/loftLight.js";
import { phoneLight } from "../lib/phoneLight.js";

const icons = {
  buy: "M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9",
  rent: "M13 16a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM11.5 12 21 2m-5 5 3 3m0-6 3 3",
  sell: "M3 21h18M6 21V6l9-3v18m0-12h4v12M9 10h2m-2 4h2",
  sun: "M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  moon: "M21 14.5A9.5 9.5 0 0 1 9.5 3 9.5 9.5 0 1 0 21 14.5Z",
};

function LoftIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="23"
      height="23"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Athens",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const min = 5 * 60,
  max = 23 * 60;
const limit = (n) => Math.min(max, Math.max(min, n));
const pad = (n) => String(n).padStart(2, "0");
const storage = "leaf.phone.sunlight";
const photo = asset("assets/hero_image.webp");
const surface = { "--lp-photo": `url("${photo}")` };

function initialTime() {
  try {
    const raw = sessionStorage.getItem(storage);
    if (raw && Number.isInteger(+raw)) return limit(+raw);
  } catch {
    /* Optional preference. */
  }
  return null;
}

export function PhoneLoft({ lang, t }) {
  const el = lang === "el";
  // The shared clock starts after mount. Avoid fading up from a false midnight.
  const [firstMinute] = useState(() => Math.floor(Date.now() / 60000) * 60000);
  const now = useAthensClock() ?? firstMinute;
  const [manual, setManual] = useState(initialTime);
  const [scrubbing, setScrubbing] = useState(false);
  const scene = useRef(null);
  const drag = useRef(null);
  const [hh, mm] = clock.format(now).split(":").map(Number);
  const local = hh * 60 + mm;
  const time = manual ?? local;
  const stamp = pad(Math.floor(time / 60)) + ":" + pad(time % 60);
  // Use the site's seasonal sunrise and sunset for the chosen Athens time.
  const light = phoneLight(now + (time - local) * 60000);

  function choose(minutes, direct = false) {
    setScrubbing(direct);
    setManual(minutes);
  }

  useEffect(() => {
    try {
      if (manual === null) sessionStorage.removeItem(storage);
      else sessionStorage.setItem(storage, String(manual));
    } catch {
      /* Private browsing still supports the slider. */
    }
  }, [manual]);

  useEffect(() => {
    const room = scene.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    function move() {
      frame = null;
      const offset = reduced.matches
        ? 0
        : Math.min(Math.max(window.scrollY, 0) / 14, 26);
      room.style.setProperty("--lp-y", offset + "px");
    }
    function scroll() {
      if (
        !reduced.matches &&
        !frame &&
        window.scrollY < window.innerHeight * 1.5
      )
        frame = requestAnimationFrame(move);
    }
    move();
    window.addEventListener("scroll", scroll, { passive: true });
    reduced.addEventListener("change", move);
    return () => {
      window.removeEventListener("scroll", scroll);
      reduced.removeEventListener("change", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      time: limit(time),
      id: event.pointerId,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function slide(event) {
    const from = drag.current;
    if (from?.id !== event.pointerId) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) < Math.max(8, Math.abs(event.clientY - from.y))) return;
    const change = (dx * (max - min)) / event.currentTarget.clientWidth;
    choose(limit(Math.round(from.time + change)), true);
  }
  return (
    <section
      className="lp-loft"
      aria-labelledby="home-heading"
      data-light={light.phase}
      data-scrubbing={scrubbing || undefined}
      style={light.style}
    >
      <h1 id="home-heading" className="leaf-visually-hidden">
        {t.heading}
      </h1>
      <div
        className="lp-scene"
        ref={scene}
        aria-hidden="true"
        onPointerDown={start}
        onPointerMove={slide}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div className="leaf-loft-photo" style={surface}>
          <img
            src={photo}
            alt=""
            width="1600"
            height="893"
            draggable="false"
            fetchPriority="high"
          />
          <div className="lp-stairs" />
          <div className="lp-furniture" />
          <div className="leaf-loft-dusk" />
          <div className="lp-skylight" />
          <div className="lp-cast" />
          <div className="leaf-loft-sun" />
          <div className="leaf-loft-lights" />
        </div>
      </div>
      <p className="lp-tagline">
        {t.tagline.lead} <em>{t.tagline.accent}</em>
      </p>
      <div className="lp-light">
        <div className="lp-clock">
          <span>
            {el ? "ΑΘΗΝΑ" : "ATHENS"} ·{" "}
            <output htmlFor="lp-hour">{stamp}</output>
          </span>
          <button
            type="button"
            aria-pressed={manual === null}
            onClick={() => choose(null)}
          >
            {el ? "Τοπική ώρα" : "Local time"}
          </button>
        </div>
        <div className="lp-slider">
          <button
            type="button"
            aria-label={el ? "Ημέρα" : "Day"}
            onClick={() => choose(720)}
          >
            <LoftIcon name="sun" />
          </button>
          <input
            type="range"
            min={min}
            max={max}
            step="1"
            id="lp-hour"
            value={limit(time)}
            aria-valuetext={stamp}
            aria-label={el ? "Ώρα φωτισμού του χώρου" : "Loft lighting time"}
            onChange={(event) => choose(event.target.valueAsNumber, true)}
          />
          <button
            type="button"
            aria-label={el ? "Βράδυ" : "Evening"}
            onClick={() => choose(max)}
          >
            <LoftIcon name="moon" />
          </button>
        </div>
      </div>
      <nav className="lp-actions" aria-label={t.navLabel}>
        {Object.entries(
          el
            ? { buy: "Αγορά", rent: "Ενοικίαση", sell: "Ανάθεση" }
            : { buy: "Buy", rent: "Rent", sell: "Sell" },
        ).map(([key, label]) => (
          <Link key={key} to={routes[key][lang]}>
            <LoftIcon name={key} />
            {label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
