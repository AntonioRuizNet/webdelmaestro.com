import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/related.js", import.meta.url), "utf8");
const { relatedArticles, articleCategoryLinks, titleTokens } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const art = (slug, title, category = "recursos-educativos-generales") => ({ slug, title, category: { slug: category } });
const articles = [
  art("tangram-para-imprimir", "Tangram para imprimir", "matematicas"),
  art("tangram-animales", "Figuras de tangram: animales", "matematicas"),
  art("tangram-animales-2", "Figuras de tangram: animales (II)", "matematicas"),
  art("tangrams-letras", "Tangrams de letras", "matematicas"),
  art("sumas", "Sumas para imprimir", "matematicas"),
  art("poemas", "Poemas de otoño", "lengua"),
  art("navidad", "Dibujos de Navidad", "celebraciones-fechas"),
];
const assignments = new Map(articles.map((article) => [article.slug, [article.category.slug]]));

test("joins singular and plural and ignores filler words", () => {
  assert.deepEqual([...titleTokens("Los colores: guía práctica para familias (II)")], ["color"]);
  assert.deepEqual([...titleTokens("Color")], ["color"]);
});

test("relates by topic, never itself, one per series", () => {
  const result = relatedArticles(articles[0], articles, assignments, 3).map((article) => article.slug);
  assert.ok(!result.includes("tangram-para-imprimir"));
  assert.ok(result.includes("tangrams-letras"));
  assert.equal(result.filter((slug) => slug.startsWith("tangram-animales")).length, 1);
  assert.ok(!result.includes("poemas") && !result.includes("navidad"));
});

test("is stable between calls and with the list reordered", () => {
  const first = relatedArticles(articles[4], articles, assignments, 4).map((article) => article.slug);
  const again = relatedArticles(articles[4], [...articles].reverse(), assignments, 4).map((article) => article.slug);
  assert.deepEqual(again.slice().sort(), first.slice().sort());
  assert.deepEqual(relatedArticles(articles[4], articles, assignments, 4).map((article) => article.slug), first);
});

test("lists linkable categories with the specific one first", () => {
  const categories = [{ slug: "recursos-educativos-generales", name: "Generales" }, { slug: "primaria", name: "Primaria" }, { slug: "matematicas", name: "Matemáticas" }, { slug: "sumas", name: "Sumas" }];
  const post = { slug: "x", category: { slug: "recursos-educativos-generales" } };
  const links = articleCategoryLinks(post, categories, new Map([["x", ["primaria", "matematicas", "sumas", "sin-pagina"]]]), new Set(["sumas"]));
  assert.deepEqual(links.map((link) => link.slug), ["matematicas", "primaria", "recursos-educativos-generales"]);
  assert.equal(links[0].href, "/matematicas/");
});
