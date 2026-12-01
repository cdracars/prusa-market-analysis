import type { MarketItem } from "./market";

export const families = [
  { id: "mk", name: "MK / i3", detail: "The original lineage", code: "01" },
  { id: "core", name: "CORE", detail: "CORE ONE & ONE L", code: "02" },
  { id: "mini", name: "MINI", detail: "MINI & MINI+", code: "03" },
  { id: "xl", name: "XL", detail: "XL & XL+", code: "04" },
  { id: "resin", name: "Resin", detail: "SL1, SL1S & SLX", code: "05" },
  { id: "pro", name: "Pro systems", detail: "HT90 & AFS", code: "06" },
  {
    id: "multi",
    name: "Cross-family",
    detail: "Multiple families named",
    code: "07",
  },
  {
    id: "other",
    name: "Other / unknown",
    detail: "Not yet placed",
    code: "08",
  },
] as const;
export type Family = (typeof families)[number]["id"];
const familyPatterns: [Family, RegExp][] = [
  ["mk", /\b(?:MK\s*\d|I3\b)/i],
  ["core", /\bCORE(?:\s*(?:ONE|1))?\b/i],
  ["mini", /\bMINI\b/i],
  ["xl", /\bXL\b/i],
  ["resin", /\b(?:SL1S?|SLX)\b/i],
  ["pro", /\b(?:HT90|AFS)\b/i],
];
export function familyOf(item: Pick<MarketItem, "model" | "title">): Family {
  const model = familyPatterns
    .filter(([, pattern]) => pattern.test(item.model))
    .map(([family]) => family);
  if (model.length) return model.length === 1 ? model[0] : "multi";
  const title = familyPatterns
    .filter(([, pattern]) => pattern.test(item.title))
    .map(([family]) => family);
  return title.length > 1 ? "multi" : (title[0] ?? "other");
}
export function familyName(item: Pick<MarketItem, "model" | "title">): string {
  return families.find((family) => family.id === familyOf(item))!.name;
}
export const componentGroups = [
  "All components",
  "Toolhead & extrusion",
  "Build surface & heating",
  "Motion & frame",
  "Electronics & wiring",
  "Multi-material",
  "Enclosures & accessories",
  "Upgrades & conversions",
  "Other parts",
] as const;
export function componentOf(title: string): (typeof componentGroups)[number] {
  if (/\b(?:upgrade|conversion)\b/i.test(title))
    return "Upgrades & conversions";
  if (/\bMMU\d*\b|multi.material/i.test(title)) return "Multi-material";
  if (
    /nozzle|nextruder|extruder|hotend|hot end|heatbreak|heater block|fan shroud|silicone sock/i.test(
      title,
    )
  )
    return "Toolhead & extrusion";
  if (/build plate|sheet|heatbed|heat bed|print bed/i.test(title))
    return "Build surface & heating";
  if (/board|sensor|thermistor|wiring|cable|power supply|display/i.test(title))
    return "Electronics & wiring";
  if (/belt|bearing|pulley|motor|frame|rod|screw|rubber pad/i.test(title))
    return "Motion & frame";
  if (/enclosure|spool holder|camera|case|cover/i.test(title))
    return "Enclosures & accessories";
  return "Other parts";
}
