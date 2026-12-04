import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/publish-date.js", import.meta.url), "utf8");
const { formatPublished, formatPublishedShort } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

test("formats in Madrid time (winter, UTC+1)", () => {
  assert.equal(formatPublished("2026-12-04T09:35:00Z"), "4 de diciembre de 2026, 10:35");
  assert.equal(formatPublishedShort("2026-12-04T09:35:00Z"), "4 dic 2026, 10:35");
});

test("formats in Madrid time (summer, UTC+2) and across midnight", () => {
  assert.equal(formatPublished("2026-07-31T22:05:00Z"), "1 de agosto de 2026, 00:05");
});

test("returns null for missing or invalid dates", () => {
  assert.equal(formatPublished(null), null);
  assert.equal(formatPublished("no es fecha"), null);
  assert.equal(formatPublishedShort(undefined), null);
});
