import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/category-utils.js", import.meta.url), "utf8");
const { categoryConflict, categoryPath, paginateCategory, validCategory, categoryFilterCounts, categoryPageUrl, filterGroupResolver, countPublishedToday } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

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

test("counts resources published today in Spanish time", () => {
  const now = new Date("2026-12-03T23:30:00Z"); // 00:30 del 4 de diciembre en Madrid
  const articles = [
    { slug: "a", category: { slug: "infantil" }, published_at: "2026-12-03T23:10:00Z" },
    { slug: "b", category: { slug: "infantil" }, published_at: "2026-12-03T10:00:00Z" },
    { slug: "c", category: { slug: "infantil" }, published_at: null },
    { slug: "d", category: { slug: "primaria" }, published_at: "2026-12-04T08:00:00Z" },
  ];
  assert.equal(countPublishedToday(articles, now), 2);
  assert.equal(paginateCategory(articles, "infantil", "1", 12, null, [], undefined, now).today, 1);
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

test("keeps the stage mandatory, ORs options within a group and ANDs across groups", () => {
  const articles = ["a", "b", "c", "d", "e"].map((slug) => ({ slug }));
  const assignments = new Map([
    ["a", ["infantil", "arte", "fichas-imprimibles"]],
    ["b", ["infantil", "arte"]],
    ["c", ["infantil", "lengua", "fichas-imprimibles"]],
    ["d", ["primaria", "arte", "fichas-imprimibles"]],
    ["e", ["infantil", "lengua", "pascua"]],
  ]);
  const categories = [["infantil", "Infantil"], ["primaria", "Primaria"], ["arte", "Arte"], ["lengua", "Lengua"], ["ingles", "Inglés"], ["fichas-imprimibles", "Fichas imprimibles"], ["pascua", "Pascua"]].map(([slug, name]) => ({ slug, name }));
  const groupOf = filterGroupResolver(categories);
  const total = (filters) => paginateCategory(articles, "infantil", "1", 12, assignments, filters, groupOf).total;
  assert.equal(total([]), 4);
  assert.equal(total(["arte"]), 2);
  assert.equal(total(["arte", "lengua"]), 4);
  assert.equal(total(["arte", "lengua", "fichas-imprimibles"]), 2);
  assert.equal(total(["fichas-imprimibles", "pascua"]), 0);
  assert.equal(total(["ingles"]), 0);
  const counts = categoryFilterCounts(articles, "infantil", ["arte", "fichas-imprimibles"], categories, assignments, groupOf);
  assert.equal(counts.arte, 1);
  assert.equal(counts.lengua, 1);
  assert.equal(counts["fichas-imprimibles"], 1);
  assert.equal(counts.pascua, 0);
  assert.equal(counts.primaria, 0);
  assert.equal(categoryPageUrl("base", ["arte", "primaria"], 2), "/base/?filter=arte&filter=primaria&page=2");
});
