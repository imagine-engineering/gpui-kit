#!/usr/bin/env bun
/** Check that Kit's official backend uses one immutable GPUI Git source. */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

type Dependency = string | { package?: string; version?: string; git?: string; rev?: string };
const manifestPath = process.argv[2] ?? join(resolve(import.meta.dir, ".."), "Cargo.toml");
const manifest = Bun.TOML.parse(readFileSync(manifestPath, "utf8")) as {
  workspace?: { dependencies?: Record<string, Dependency> };
};
const deps = manifest.workspace?.dependencies ?? {};
const foundation = "https://github.com/imagine-engineering/gpui";
const expected = {
  gpui: "gpui",
  gpui_platform: "gpui_platform",
  gpui_apple: "gpui_platform_apple",
  gpui_web: "gpui_platform_web",
  gpui_macros: "gpui-macros",
  "sum-tree": "gpui_sum_tree",
};
const core = deps.gpui;
const errors: string[] = [];

for (const [alias, name] of Object.entries(expected)) {
  const dep = deps[alias];
  if (!dep || typeof dep === "string" || (dep.package ?? alias) !== name ||
      dep.git !== foundation || !/^[0-9a-f]{40}$/.test(dep.rev ?? "") ||
      !/^=\d+\.\d+\.\d+$/.test(dep.version ?? "") ||
      typeof core !== "object" || dep.rev !== core.rev || dep.version !== core.version) {
    errors.push(`${alias} must pin ${name} to the same foundation Git SHA and exact version as gpui`);
  }
}
for (const [alias, dep] of Object.entries(deps)) {
  const name = typeof dep === "string" ? alias : (dep.package ?? alias);
  if (name.startsWith("gpui-pre")) errors.push(`legacy snapshot dependency: ${name}`);
}
if (errors.length) {
  for (const error of errors) console.error(`::error file=Cargo.toml::${error}`);
  process.exit(1);
}
console.log("Kit's official backend is pinned to a single foundation revision");
