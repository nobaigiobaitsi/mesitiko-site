import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneLight } from "../src/lib/phoneLight.js";
import { athensSunTimes } from "../src/lib/loftLight.js";

for (const date of ["2026-06-21", "2026-12-17"]) {
  test("Phone light follows the sun continuously on " + date, () => {
    const day = Date.parse(date + "T00:00Z");
    const { sunrise, sunset } = athensSunTimes(day);
    const noon = (sunrise + sunset) / 2;
    const night = phoneLight(day).style;
    assert.equal(phoneLight(sunrise).phase, "morning");
    assert.equal(phoneLight(noon).phase, "day");
    assert.equal(phoneLight(sunset - 60000).phase, "golden");
    assert.equal(phoneLight(sunset + 60000).phase, "dusk");
    assert.equal(phoneLight(day).phase, "evening");
    assert.ok(+night["--loft-shade"] < 0.85);
    assert.ok(+night["--loft-lamps"] > 0.95);
    assert.ok(+phoneLight(noon).style["--lp-glass"] > 0.99);
    assert.ok(+phoneLight(sunset).style["--loft-lamps"] > 0.5);

    let previous = night;
    for (let minute = 1; minute < 1440; minute++) {
      const current = phoneLight(day + minute * 60000).style;
      for (const [key, value] of Object.entries(current)) {
        const n = parseFloat(value);
        const percent = value.endsWith("%");
        assert.ok(n >= 0 && n <= (percent ? 100 : 1));
        assert.ok(
          Math.abs(n - parseFloat(previous[key])) < (percent ? 0.25 : 0.02),
          key + " jumped at minute " + minute,
        );
      }
      previous = current;
    }
  });
}
