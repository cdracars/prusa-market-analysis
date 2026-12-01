import { readFileSync } from "node:fs";
import { validateForPublication } from "../src/lib/market.ts";

try {
  const path = process.argv[2];
  if (!path)
    throw new Error(
      "Usage: node scripts/validate-feed.ts path/to/listings.json",
    );
  const input: unknown = JSON.parse(readFileSync(path, "utf8"));
  const snapshot = validateForPublication(input);
  console.log(
    `Feed validated: ${snapshot.items.length} distinct observations.`,
  );
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Feed validation failed.",
  );
  process.exitCode = 1;
}
