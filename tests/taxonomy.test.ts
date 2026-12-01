import assert from "node:assert/strict";
import { test } from "node:test";
import { familyOf, componentOf } from "../src/lib/taxonomy.ts";
import { comparableGroups, readSnapshot } from "../src/lib/market.ts";

test("printer families retain generations without conflating listing kinds", () => {
  for (const [model, family] of [
    ["MK3.5S", "mk"],
    ["MK4S", "mk"],
    ["CORE ONE L+", "core"],
    ["MINI+", "mini"],
    ["XL+", "xl"],
    ["SL1S SPEED", "resin"],
    ["SLX", "resin"],
    ["HT90", "pro"],
    ["AFS", "pro"],
  ]) {
    assert.equal(
      familyOf({ model, title: `Prusa ${model} assembly kit` }),
      family,
    );
  }
});
test("uncertain compatibility remains cross-family or unknown", () => {
  assert.equal(
    familyOf({ model: "Unknown", title: "Prusa MK4 and CORE ONE build plate" }),
    "multi",
  );
  assert.equal(
    familyOf({ model: "Unknown", title: "Prusa Signature Oak printer" }),
    "other",
  );
  assert.equal(
    familyOf({
      model: "MK4S",
      title: "Prusa MK4S printer with a MINI included",
    }),
    "mk",
  );
});
test("part purpose stays distinct from complete assembly kits", () => {
  assert.equal(
    componentOf("Prusa MK3 to MK4 upgrade kit"),
    "Upgrades & conversions",
  );
  assert.equal(componentOf("Nextruder nozzle"), "Toolhead & extrusion");
  assert.equal(componentOf("Prusa heatbed"), "Build surface & heating");
  assert.equal(componentOf("LoveBoard with sensor"), "Electronics & wiring");
  assert.equal(componentOf("Timing pulley"), "Motion & frame");
  assert.equal(componentOf("MMU3 kit"), "Multi-material");
});

test("price comparisons keep unlike components separate", () => {
  const items = readSnapshot({
    listings: [
      {
        title: "Prusa MK4S nozzle",
        price: 20,
        link: "https://www.ebay.com/itm/123000000001",
        model: "MK4S",
        listing_kind: "parts_or_upgrade",
      },
      {
        title: "Prusa MK4S timing pulley",
        price: 5,
        link: "https://www.ebay.com/itm/123000000002",
        model: "MK4S",
        listing_kind: "parts_or_upgrade",
      },
    ],
  }).items;
  const groups = comparableGroups(items);
  assert.equal(groups.length, 2);
  assert.deepEqual(
    new Set(groups.map((group) => group.component)),
    new Set(["Toolhead & extrusion", "Motion & frame"]),
  );
});
