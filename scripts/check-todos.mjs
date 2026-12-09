// Sjekker at alle TODO/FIXME/HACK i koden peker på et GitHub-issue: TODO(#123): …
// Kjøres som en del av `pnpm lint`.
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const roots = ["app", "e2e", "scripts"];
const extensions = /\.(ts|tsx|js|mjs|css)$/;
const marker = /\b(TODO|FIXME|HACK)\b/;
const allowed = /\b(TODO|FIXME|HACK)\(#\d+\):/;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (extensions.test(entry.name)) yield path;
  }
}

const violations = [];

for (const root of roots) {
  for await (const file of walk(root)) {
    // Ikke sjekk dette skriptet selv: det beskriver formatet i kommentarer og regex.
    if (file === join("scripts", "check-todos.mjs")) continue;
    const lines = (await readFile(file, "utf8")).split("\n");
    lines.forEach((line, i) => {
      if (marker.test(line) && !allowed.test(line)) {
        violations.push(
          `${relative(".", file)}:${i + 1}: ${line.trim()}`.replaceAll(
            "\\",
            "/",
          ),
        );
      }
    });
  }
}

if (violations.length > 0) {
  console.error(
    "TODO/FIXME/HACK må peke på et GitHub-issue, f.eks. TODO(#12): …\n",
  );
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}
