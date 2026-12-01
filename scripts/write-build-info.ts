import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
if (!/^[a-f0-9]{40}$/.test(commit))
  throw new Error("Cannot identify the source commit");
writeFileSync(
  "public/build-info.json",
  JSON.stringify({ commit, built_at: new Date().toISOString() }, null, 2) +
    "\n",
);
