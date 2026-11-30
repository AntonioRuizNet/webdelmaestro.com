import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/category-utils.js", import.meta.url), "utf8");
const { categoryConflict, categoryPath, paginateCategory, validCategory, categoryFilterCounts, categoryPageUrl } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

test("paginates only matching articles in a deterministic order", () => {
  const articles = Array.from({ length: 25 }, (_, index) => ({ slug: `recurso-${String(index).padStart(2, "0")}`, category: { slug: "infantil" }, published_at: "2026-01-01" }));
  articles.push({ slug: "otro", category: { slug: "primaria" }, published_at: "2026-01-01" });
  const first = paginateCategory(articles, "infantil", "1");
  const third = paginateCategory(articles, "infantil", "3");
  assert.equal(first.total, 25);
  assert.equal(first.pages, 3);
  assert.equal(first.articles.length, 12);
  assert.equal(third.articles.length, 1);
  assert.equal(new Set([...first.articles, ...paginateCategory(articles, "infantil", "2").articles, ...third.articles].map((item) => item.slug)).size, 25);
  assert.equal(paginateCategory(articles, "infantil", "4"), null);
  assert.equal(paginateCategory(articles, "infantil", ["1", "2"]), null);
  assert.equal(paginateCategory(articles, "infantil", "-1"), null);
});

test("checks slugs and identifies reserved and article collisions", () => {
  assert.ok(validCategory({ name: "Infantil", slug: "infantil" }));
  assert.ok(!validCategory({ name: "Invalid", slug: "../admin" }));
  assert.equal(categoryPath("educacion-fisica"), "/educacion-fisica/");
  assert.equal(categoryConflict("buscar", []), "reserved");
  assert.equal(categoryConflict("infantil", [{ slug: "infantil" }]), "article");
  assert.equal(categoryConflict("primaria", [{ slug: "infantil" }]), null);
});

test("includes assignments to several categories without duplicating articles", () => {
  const articles = [{ slug: "ficha", category: { slug: "principal" }, published_at: "2026-01-01" }];
  const assignments = new Map([["ficha", ["principal", "infantil", "matematicas"]]]);
  assert.equal(paginateCategory(articles, "infantil", undefined, 12, assignments).total, 1);
  assert.equal(paginateCategory(articles, "matematicas", undefined, 12, assignments).total, 1);
  assert.equal(paginateCategory(articles, "arte", undefined, 12, assignments).total, 0);
});

test("intersects filters and counts each option with the other selected filters", () => {
  const articles = ["a", "b", "c"].map((slug) => ({ slug }));
  const assignments = new Map([["a", ["base", "arte", "primaria"]], ["b", ["base", "arte"]], ["c", ["base", "primaria"]]]);
  const categories = ["base", "arte", "primaria", "ingles"].map((slug) => ({ slug }));
  assert.equal(paginateCategory(articles, "base", "1", 12, assignments, ["arte", "primaria"]).total, 1);
  assert.equal(paginateCategory(articles, "base", "1", 12, assignments, ["ingles"]).total, 0);
  assert.deepEqual(categoryFilterCounts(articles, "base", ["arte", "primaria"], categories, assignments), { base: 1, arte: 2, primaria: 2, ingles: 0 });
  assert.equal(categoryPageUrl("base", ["arte", "primaria"], 2), "/base/?filter=arte&filter=primaria&page=2");
});
