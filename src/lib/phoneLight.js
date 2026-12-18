import { athensSunTimes } from "./loftLight.js";

function fade(start, end, value) {
  const x = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

// The roof, window light and interior lamps follow overlapping curves.
// Times are relative to today's solar events, including in manual mode.
export function phoneLight(instant) {
  const { sunrise, sunset } = athensSunTimes(instant);
  const morning = (instant - sunrise) / 60000;
  const late = (instant - sunset) / 60000;
  const daylight = fade(-80, 105, morning) * (1 - fade(-90, 110, late));
  const lamps = 1 - fade(-50, 75, morning) * (1 - fade(-85, 60, late));
  const dawn = fade(-85, 25, morning) * (1 - fade(25, 185, morning));
  const gold = fade(-185, -22, late) * (1 - fade(-22, 105, late));
  const path = fade(sunrise - 60 * 60000, sunset + 60 * 60000, instant);
  const height = Math.sin(path * Math.PI);
  const phase =
    morning < -80 || late >= 110
      ? "evening"
      : morning < 185
        ? "morning"
        : late < -185
          ? "day"
          : late < 0
            ? "golden"
            : "dusk";

  return {
    phase,
    style: {
      "--loft-shade": (0.78 * (1 - daylight)).toFixed(4),
      "--loft-lamps": lamps.toFixed(4),
      "--loft-dawn": (0.88 * dawn).toFixed(4),
      "--loft-gold": (0.82 * gold).toFixed(4),
      "--lp-glass": (daylight * (0.68 + 0.32 * height)).toFixed(4),
      "--lp-path": path.toFixed(4),
      "--lp-x": (37 + 19 * path).toFixed(3) + "%",
      "--lp-h": (48 - 26 * height).toFixed(3) + "%",
    },
  };
}
