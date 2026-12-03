import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const output = resolve(root, "site-dist");
const entries = [
  "index.html",
  "manifest.webmanifest",
  "service-worker.js",
  "icons",
  "vendor/xlsx.mjs",
  "styles",
  "src",
  "dist/au-degree-audit-standalone.html"
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const entry of entries) {
  const destination = resolve(output, entry);
  await mkdir(dirname(destination), { recursive: true });
  await cp(resolve(root, entry), destination, { recursive: true });
}
await writeFile(resolve(output, ".nojekyll"), "");
console.log(`prepared ${entries.length} site entries in site-dist/`);
