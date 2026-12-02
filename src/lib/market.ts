import { componentOf } from "./taxonomy.ts";

export type Kind =
  | "printer"
  | "printer_kit"
  | "printer_bundle"
  | "parts_or_upgrade"
  | "unclassified";
export type PriceKind = "asking" | "current_bid" | "mixed";
export interface MarketItem {
  id: string;
  title: string;
  model: string;
  category: Kind;
  price: number;
  shipping: number | null;
  currency: string;
  condition: string;
  priceKind: PriceKind;
  link: string;
  observedAt: string | null;
  timeBasis: string;
}
export interface Snapshot {
  timestamp: string | null;
  items: MarketItem[];
  rejected: number;
  duplicates: number;
  route: string;
  queries: string[];
  pages: number | null;
  issues: string[];
  legacy: boolean;
}
export const kindNames: Record<Kind, string> = {
  printer: "Assembled printer",
  printer_kit: "Assembly kit",
  printer_bundle: "Printer bundle",
  parts_or_upgrade: "Parts & upgrades",
  unclassified: "Needs review",
};
export const priceNames: Record<PriceKind, string> = {
  asking: "Asking price",
  current_bid: "Current bid",
  mixed: "Mixed format",
};
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}
function amount(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^\d+(?:\.\d{1,2})?$/.test(value))
    return null;
  const result = Number(value);
  return Number.isFinite(result) && result >= 0 ? result : null;
}
function date(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T/.test(value) ||
    !/(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  )
    return null;
  return Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString()
    : null;
}
function category(row: Record<string, unknown>): Kind {
  const value = text(row.listing_kind);
  if (Object.hasOwn(kindNames, value)) return value as Kind;
  if (row.category === "upgrade") return "parts_or_upgrade";
  const title = text(row.title);
  const [offer, ...extras] = title.split(
    /\s+(?:with|w\/|includes?|plus|\+)\s+/i,
  );
  // "Filament 3D printer" describes a machine's printing process, not a spool.
  const mainOffer = offer.replace(
    /\bfilament(?=\s+(?:3[\s-]*d\s+)?printers?\b)/gi,
    "",
  );
  if (
    /\b(upgrades?|nozzles?|hotends?|sheets?|build plates?|spares?|replacements?|fans?|screws?|pads?|heater blocks?|pulleys|pulley|filament|sensors?|enclosures?)\b/i.test(
      mainOffer,
    )
  )
    return "parts_or_upgrade";
  if (/\bkit\b/i.test(mainOffer)) return "printer_kit";
  if (row.category !== "printer") return "unclassified";
  return /\b(enclosures?|filament|mmu\d*|tools?|cameras?|spares?|nozzles?|accessories)\b/i.test(
    extras.join(" "),
  )
    ? "printer_bundle"
    : "printer";
}
export function readSnapshot(input: unknown): Snapshot {
  if (!record(input) || !Array.isArray(input.listings))
    throw new Error(
      "Choose current/listings.json from a successful collection.",
    );
  if (
    input.total_listings !== undefined &&
    input.total_listings !== input.listings.length
  )
    throw new Error("Snapshot count does not match its listing records.");
  const timestamp = date(input.timestamp);
  const unique = new Map<string, MarketItem>();
  const disputed = new Set<string>();
  let rejected = 0,
    duplicates = 0;
  for (const raw of input.listings) {
    if (!record(raw)) {
      rejected++;
      continue;
    }
    const price = amount(raw.price);
    const title = text(raw.title);
    let url: URL;
    try {
      url = new URL(text(raw.link));
    } catch {
      rejected++;
      continue;
    }
    const id = url.pathname.match(
      /^\/itm\/(?:[^/]+\/)?(\d{9,15})(?:\/|$)/,
    )?.[1];
    if (
      !id ||
      !["ebay.com", "www.ebay.com"].includes(url.hostname) ||
      !["https:", "http:"].includes(url.protocol) ||
      !price ||
      !title ||
      (raw.item_id !== undefined && String(raw.item_id) !== id)
    ) {
      rejected++;
      continue;
    }
    const currency = text(raw.currency, "USD").toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      rejected++;
      continue;
    }
    const priceKind =
      raw.price_kind === "current_bid" || raw.auction_type === "Auction"
        ? "current_bid"
        : raw.price_kind === "mixed" || raw.auction_type === "Hybrid"
          ? "mixed"
          : "asking";
    const item: MarketItem = {
      id,
      title,
      price,
      currency,
      category: category(raw),
      model: text(raw.model, "Unknown"),
      shipping: amount(raw.shipping_cost),
      condition: text(raw.condition, "Unknown").toLowerCase(),
      priceKind,
      link: `https://www.ebay.com/itm/${id}`,
      observedAt: date(raw.observed_at) ?? timestamp,
      timeBasis: text(
        raw.time_basis,
        timestamp ? "Snapshot timestamp" : "Capture timezone unknown",
      ),
    };
    const prior = unique.get(id);
    if (prior) {
      duplicates++;
      if (JSON.stringify(prior) !== JSON.stringify(item)) disputed.add(id);
    }
    unique.set(id, item);
  }
  for (const id of disputed) unique.delete(id);
  rejected += disputed.size;
  if (input.listings.length && !unique.size)
    throw new Error(
      "No usable listings were found. The previous view has been retained.",
    );
  const coverage = record(input.coverage) ? input.coverage : {};
  return {
    timestamp,
    items: [...unique.values()],
    rejected,
    duplicates,
    route: text(coverage.route, "Saved eBay snapshot"),
    pages: Array.isArray(coverage.pages) ? coverage.pages.length : null,
    queries: Array.isArray(coverage.queries)
      ? coverage.queries.filter((q): q is string => typeof q === "string")
      : [],
    issues: Array.isArray(coverage.issues)
      ? coverage.issues.filter((q): q is string => typeof q === "string")
      : [],
    legacy: input.schema_version !== 2,
  };
}
export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b),
    middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function recencyWeight(item: MarketItem, now = Date.now()): number {
  const observed = item.observedAt ? Date.parse(item.observedAt) : NaN;
  const age = (now - observed) / 86400000;
  if (!Number.isFinite(age) || age < 0 || /unknown/i.test(item.timeBasis))
    return 0.001;
  return Math.max(0.001, 2 ** (-age / 7));
}

function weightedMedian(rows: MarketItem[], now: number): number {
  const sorted = [...rows].sort((a, b) => a.price - b.price);
  const total = sorted.reduce((sum, row) => sum + recencyWeight(row, now), 0);
  let cumulative = 0;
  for (let index = 0; index < sorted.length; index++) {
    cumulative += recencyWeight(sorted[index], now);
    if (Math.abs(cumulative - total / 2) <= total * 1e-12 && sorted[index + 1])
      return (sorted[index].price + sorted[index + 1].price) / 2;
    if (cumulative > total / 2) return sorted[index].price;
  }
  return sorted[sorted.length - 1].price;
}

export function validateForPublication(input: unknown): Snapshot {
  const snapshot = readSnapshot(input);
  if (snapshot.rejected)
    throw new Error(
      "Feed contains invalid observations; current data must be preserved.",
    );
  if (!snapshot.items.length) {
    const coverage =
      record(input) && record(input.coverage) ? input.coverage : null;
    if (
      !record(input) ||
      input.schema_version !== 2 ||
      !snapshot.timestamp ||
      coverage?.route !== "local Wield" ||
      !Array.isArray(coverage.pages) ||
      !coverage.pages.length ||
      !coverage.pages.every(
        (page) =>
          record(page) && page.reported_total === 0 && page.retained === 0,
      )
    ) {
      throw new Error("Unverified empty feed; current data must be preserved.");
    }
  }
  return snapshot;
}
export function comparableGroups(items: MarketItem[], now = Date.now()) {
  const groups = new Map<string, MarketItem[]>();
  for (const item of items) {
    const key = JSON.stringify([
      item.model,
      item.category,
      item.condition,
      item.currency,
      item.priceKind,
      item.category === "parts_or_upgrade" ? componentOf(item.title) : null,
    ]);
    const rows = groups.get(key);
    if (rows) rows.push(item);
    else groups.set(key, [item]);
  }
  return [...groups]
    .map(([key, rows]) => ({
      key,
      model: rows[0].model,
      category: rows[0].category,
      component:
        rows[0].category === "parts_or_upgrade"
          ? componentOf(rows[0].title)
          : null,
      condition: rows[0].condition,
      currency: rows[0].currency,
      priceKind: rows[0].priceKind,
      count: rows.length,
      effectiveCount: rows.reduce(
        (sum, row) => sum + recencyWeight(row, now),
        0,
      ),
      historicalOnly: rows.every((row) => recencyWeight(row, now) < 0.0625),
      median: weightedMedian(rows, now),
      low: Math.min(...rows.map((r) => r.price)),
      high: Math.max(...rows.map((r) => r.price)),
    }))
    .sort(
      (a, b) =>
        b.effectiveCount - a.effectiveCount || a.model.localeCompare(b.model),
    );
}
export function money(value: number | null, currency = "USD"): string {
  if (value === null) return "Unknown";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}
export function dateLabel(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value))
    : "Capture date unknown";
}
