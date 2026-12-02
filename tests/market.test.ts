import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  comparableGroups,
  readSnapshot,
  recencyWeight,
  validateForPublication,
} from "../src/lib/market.ts";
import { snapshot } from "./fixture.ts";

test("fresh prices outweigh old volume while history and ranges survive", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const base = readSnapshot(snapshot).items[3];
  const old = Array.from({ length: 20 }, (_, index) => ({
    ...base,
    id: String(index),
    price: 100,
  }));
  const fresh = {
    ...base,
    id: "fresh",
    price: 500,
    observedAt: new Date(now).toISOString(),
  };
  const undated = { ...base, id: "undated", price: 900, observedAt: null };
  const items = [...old, fresh, undated];
  const group = comparableGroups(items, now)[0];
  assert.equal(group.median, 500);
  assert.equal(group.count, 22);
  assert.equal(group.low, 100);
  assert.equal(group.high, 900);
  assert.ok(Math.abs(group.effectiveCount - 1.021) < 1e-10);
  assert.equal(group.historicalOnly, false);
  assert.equal(items.length, 22);
  assert.equal(recencyWeight(fresh, now + 7 * 86400000), 0.5);
  assert.equal(
    recencyWeight({ ...fresh, timeBasis: "Capture timezone unknown" }, now),
    0.001,
  );
  assert.equal(recencyWeight(fresh, now - 86400000), 0.001);
});

test("old-only prices stay labelled and recent groups rank above old volume", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const base = readSnapshot(snapshot).items[3];
  const old = Array.from({ length: 20 }, (_, index) => ({
    ...base,
    id: String(index),
    price: index < 10 ? 100 : 500,
  }));
  const groups = comparableGroups(
    [
      ...old,
      { ...base, model: "MK3S", observedAt: new Date(now).toISOString() },
    ],
    now,
  );
  assert.equal(groups[0].model, "MK3S");
  assert.equal(groups[1].historicalOnly, true);
  assert.equal(groups[1].median, 300);
});

test("legacy whole printers survive material descriptions and bundled accessories", () => {
  const rows = [
    { title: "5 Prusa MK3S FDM Filament 3D Printers", category: "printer" },
    {
      title: "Original Prusa I3 MK3S+ With Enclosure (and filament if needed)",
      category: "printer",
    },
    { title: "Enclosure for Prusa MK3S 3D Printer", category: "printer" },
    { title: "1kg filament for Prusa MK3S printer", category: "printer" },
    { title: "Prusa MK3S to MK4 upgrade kit", category: "upgrade" },
    { title: "Prusa MK4S printer with spare nozzles", category: "printer" },
  ].map((row, index) => ({
    ...row,
    price: 500,
    link: `https://www.ebay.com/itm/${123000000001 + index}`,
  }));
  const result = readSnapshot({ listings: rows });
  assert.deepEqual(
    result.items.map((item) => item.category),
    [
      "printer",
      "printer_bundle",
      "parts_or_upgrade",
      "parts_or_upgrade",
      "parts_or_upgrade",
      "printer_bundle",
    ],
  );
});

test("publication rejects the old empty-feed failure and allows verified empty captures", () => {
  assert.throws(
    () =>
      validateForPublication({
        timestamp: "2025-09-02T12:00:00Z",
        total_listings: 0,
        listings: [],
      }),
    /Unverified empty/,
  );
  assert.throws(
    () =>
      validateForPublication({ ...snapshot, total_listings: 0, listings: [] }),
    /Unverified empty/,
  );
  assert.equal(
    validateForPublication({
      schema_version: 2,
      timestamp: "2026-12-01T12:00:00Z",
      total_listings: 0,
      listings: [],
      coverage: {
        route: "local Wield",
        pages: [{ reported_total: 0, retained: 0 }],
      },
    }).items.length,
    0,
  );
});

test("the checked-in web feed satisfies the reader contract", () => {
  const value: unknown = JSON.parse(
    readFileSync(
      new URL("../public/data/current/listings.json", import.meta.url),
      "utf8",
    ),
  );
  const parsed = readSnapshot(value);
  assert.equal(parsed.rejected, 0);
  assert.ok(parsed.items.every((item) => Number.isFinite(item.price)));
});

test("new and old envelopes keep unknown shipping and legacy assumptions visible", () => {
  const parsed = readSnapshot(snapshot);
  assert.equal(parsed.items.length, 28);
  assert.equal(parsed.items[0].category, "printer_kit");
  assert.equal(parsed.items[0].shipping, null);
  assert.equal(parsed.items[26].priceKind, "current_bid");
  const old = readSnapshot({
    timestamp: "2025-01-01T12:00:00",
    listings: [
      {
        ...snapshot.listings[0],
        listing_kind: undefined,
        observed_at: undefined,
      },
    ],
  });
  assert.equal(old.legacy, true);
  assert.equal(old.timestamp, null);
  assert.equal(old.items[0].observedAt, null);
});
test("comparisons separate models, kinds, conditions, currencies and bidding", () => {
  const parsed = readSnapshot(snapshot);
  const groups = comparableGroups(parsed.items);
  assert.equal(
    groups.reduce((sum, group) => sum + group.count, 0),
    28,
  );
  const kit = groups.find((group) => group.category === "printer_kit");
  assert.equal(kit?.median, 300);
  assert.equal(kit?.count, 1);
  assert.equal(
    groups.find((group) => group.priceKind === "current_bid")?.count,
    1,
  );
  assert.equal(groups.find((group) => group.currency === "EUR")?.count, 1);
});
test("bad counts, ranges and unsafe URLs cannot masquerade as valid observations", () => {
  assert.throws(() => readSnapshot({ ...snapshot, total_listings: 0 }));
  assert.throws(() =>
    readSnapshot({
      listings: [{ ...snapshot.listings[0], price: "300 to 500" }],
    }),
  );
  assert.throws(() =>
    readSnapshot({
      listings: [{ ...snapshot.listings[0], link: "javascript:alert(1)" }],
    }),
  );
  const parsed = readSnapshot({
    listings: [
      snapshot.listings[0],
      snapshot.listings[0],
      { ...snapshot.listings[1], price: -1 },
    ],
  });
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.duplicates, 1);
  assert.equal(parsed.rejected, 1);
});
test("conflicting IDs are excluded completely", () => {
  const parsed = readSnapshot({
    listings: [
      snapshot.listings[0],
      { ...snapshot.listings[0], price: 999 },
      snapshot.listings[1],
    ],
  });
  assert.deepEqual(
    parsed.items.map((item) => item.id),
    [snapshot.listings[1].item_id],
  );
});
