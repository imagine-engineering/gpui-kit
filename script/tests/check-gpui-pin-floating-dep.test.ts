import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const directory = mkdtempSync(join(tmpdir(), "gpui-pin-test-"));
afterAll(() => rmSync(directory, { recursive: true, force: true }));
const root = join(import.meta.dir, "../..");
const actual = readFileSync(join(root, "Cargo.toml"), "utf8");

function check(text: string) {
  const manifest = join(directory, "Cargo.toml");
  writeFileSync(manifest, text);
  return spawnSync("bun", ["script/check-gpui-pin.ts", manifest], { cwd: root }).status;
}

test("accepts the pinned workspace", () => expect(check(actual)).toBe(0));

test("rejects a registry core even at the same version", () => {
  expect(check(actual.replace(/^gpui = \{ git = .*$/m, 'gpui = "=0.3.0"'))).toBe(1);
});

test("rejects a different SHA on the platform crate", () => {
  expect(check(actual.replace(/^(gpui_platform = .*?rev = ")[a-f0-9]{40}/m, "$1" + "f".repeat(40)))).toBe(1);
});

test("rejects a legacy core hidden behind another dependency key", () => {
  expect(check(actual.replace("[workspace.dependencies]", '[workspace.dependencies]\nother = { package = "gpui-pre", version = "=0.3.14" }'))).toBe(1);
});
