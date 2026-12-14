import { useEffect, useLayoutEffect, useState } from "react";

const storageKey = "leaf.loft.light";
let memoryMode = "auto";
const minute = 60_000;
const radians = Math.PI / 180;
const latitude = 37.9838 * radians;
const longitude = 23.7275;

// NOAA's fractional-year approximation at midday in Athens.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
// Both solar events and the entire light cycle occur within one UTC date
// here. Comparing instants in UTC handles summer time and visitors abroad.
export function athensSunTimes(now) {
  const date = new Date(now);
  const year = date.getUTCFullYear();
  const midnight = date.setUTCHours(0, 0, 0, 0);
  const jan = Date.UTC(year, 0, 1);
  const fraction = (midnight - jan) / (Date.UTC(year + 1, 0, 1) - jan);
  const g = 2 * Math.PI * fraction;
  const { cos, sin, tan, acos } = Math;
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g));
  const declination =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g);
  const angle =
    acos(
      cos(90.833 * radians) / (cos(latitude) * cos(declination)) -
        tan(latitude) * tan(declination),
    ) / radians;
  const noon = midnight + (720 - 4 * longitude - equation) * minute;
  return {
    sunrise: noon - 4 * angle * minute,
    sunset: noon + 4 * angle * minute,
  };
}

function fade(from, to, value) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

function lighting(phase, shade, lamps, dawn = 0, gold = 0) {
  return {
    phase,
    style: {
      "--loft-shade": shade.toFixed(4),
      "--loft-lamps": lamps.toFixed(4),
      "--loft-dawn": dawn.toFixed(4),
      "--loft-gold": gold.toFixed(4),
    },
  };
}

const day = lighting("day", 0, 0);
const evening = lighting("evening", 1, 1);

export function athensLight(now) {
  const { sunrise, sunset } = athensSunTimes(now);
  const morning = (now - sunrise) / minute;
  const late = (now - sunset) / minute;
  if (morning < -35 || late >= 85) return evening;
  if (morning < 130) {
    return lighting(
      "morning",
      1 - fade(-35, 40, morning),
      1 - fade(-35, 15, morning),
      fade(-35, 10, morning) * (1 - fade(15, 130, morning)),
    );
  }
  if (late < -120) return day;
  return lighting(
    late < 0 ? "golden" : "dusk",
    fade(-40, 85, late),
    fade(-15, 55, late),
    0,
    fade(-120, -32, late) * (1 - fade(-15, 62, late)),
  );
}

function readMode() {
  try {
    const saved = sessionStorage.getItem(storageKey);
    return saved === "day" || saved === "evening" ? saved : "auto";
  } catch {
    return memoryMode;
  }
}

function scene(mode) {
  if (mode === "day") return day;
  if (mode === "evening") return evening;
  return athensLight(Math.floor(Date.now() / minute) * minute);
}

export function useLoftLight() {
  // Match the static page on hydration. Restore without a fade on first paint.
  const [light, setLight] = useState(null);
  const mode = light?.mode;
  useLayoutEffect(() => {
    const saved = readMode();
    setLight({ mode: saved, ...scene(saved) });
  }, []);

  useEffect(() => {
    if (mode !== "auto") return;
    let timer;
    function schedule() {
      if (!document.hidden)
        timer = window.setTimeout(refresh, minute - (Date.now() % minute));
    }
    function refresh() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const next = scene("auto");
      setLight((current) =>
        current.mode !== "auto" || current.style === next.style
          ? current
          : { mode: "auto", ...next, changed: true },
      );
      schedule();
    }
    schedule();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [mode]);

  function choose(next) {
    memoryMode = next;
    try {
      sessionStorage.setItem(storageKey, next);
    } catch {
      // The in-memory choice still follows client-side navigation.
    }
    setLight({ mode: next, ...scene(next), changed: true });
  }

  return { ...(light ?? day), choose };
}
