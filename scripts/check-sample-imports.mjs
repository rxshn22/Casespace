/*
  Guidelines 6: sample data from the Figma frames is only for the /components showcase
  This fails the build when the app (screens, store, services, layouts) imports src/data/sample.ts
*/
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("../src/", import.meta.url).pathname;
// the showcase pages may use the sample data
const ALLOWED = new Set(["pages/ComponentsPage.tsx", "pages/LayoutSections.tsx", "pages/FeedbackSections.tsx", "pages/OnboardingSections.tsx", "data/sample.ts"]);
const IMPORT = /from\s+["'][^"']*data\/sample["']|import\(\s*["'][^"']*data\/sample["']\s*\)/;

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });

const offenders = walk(ROOT)
  .map((path) => relative(ROOT, path))
  .filter((rel) => !ALLOWED.has(rel) && IMPORT.test(readFileSync(join(ROOT, rel), "utf8")));

if (offenders.length) {
  console.error("Sample data is for the /components showcase only (Guidelines 6). Remove these imports:");
  offenders.forEach((f) => console.error(`  src/${f}`));
  process.exit(1);
}
console.log("sample data check passed");
