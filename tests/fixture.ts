// Synthetic observations for UI verification. Never published as market data.
export const snapshot = {
  schema_version: 2,
  timestamp: "2025-09-02T12:00:00Z",
  total_listings: 28,
  coverage: {
    route: "Synthetic verification fixture",
    queries: ["Prusa printer", "Prusa kit"],
    pages: [{}, {}],
    issues: [],
  },
  listings: Array.from({ length: 28 }, (_, index) => ({
    item_id: String(123000000001 + index),
    title:
      index === 0
        ? "Original Prusa XL complete printer kit"
        : index === 1
          ? "Original Prusa MK4S printer bundle with MMU3"
          : index === 2
            ? "Prusa MK4S replacement nozzle"
            : `Original Prusa ${index % 2 ? "MK4S" : "MINI+"} 3D printer ${index}`,
    model: index === 0 ? "XL" : index % 2 ? "MK4S" : "MINI+",
    category: index === 2 ? "upgrade" : "printer",
    listing_kind:
      index === 0
        ? "printer_kit"
        : index === 1
          ? "printer_bundle"
          : index === 2
            ? "parts_or_upgrade"
            : "printer",
    price: 300 + index * 15,
    shipping_cost: index % 3 === 0 ? null : index % 3 === 1 ? 0 : 25,
    currency: index === 27 ? "EUR" : "USD",
    condition: index === 0 ? "new" : "used",
    auction_type: index === 26 ? "Auction" : "Buy It Now",
    price_kind: index === 26 ? "current_bid" : "asking",
    observed_at: "2025-09-02T12:00:00Z",
    time_basis: "Synthetic test capture",
    link: `https://www.ebay.com/itm/${123000000001 + index}`,
  })),
};
