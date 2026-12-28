import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/home-blocks.js", import.meta.url), "utf8");
const { buildHomeBlocks, trimBlocks, imageUrls, candidatesOf, seriesOf, seriesKey, madridMonth, SEASONS } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const now = new Date("2026-12-15T12:00:00Z");
let n = 0;
const article = (title, extra = {}) => ({ slug: `a-${++n}`, title, excerpt: "", featured_image: `/imagenes/${"a".repeat(64)}/img-${n}.jpg`, published_at: new Date(now - n * 36e5).toISOString(), ...extra });
const categories = [{ name: "Primaria", slug: "primaria" }, { name: "Infantil", slug: "infantil" }, { name: "Fichas imprimibles", slug: "fichas-imprimibles" }, { name: "Lengua", slug: "lengua" }, { name: "Matemáticas", slug: "matematicas" }];

test("candidates need an image and a real date and skip the educacion section", () => {
  const list = candidatesOf([article("Con imagen"), article("Sin imagen", { featured_image: null }), article("Epoch", { published_at: "1970-01-01T00:00:00Z" }), article("Sin fecha", { published_at: null }), article("Aparte", { slug: "educacion/x" })]);
  assert.deepEqual(list.map((item) => item.title), ["Con imagen"]);
});

test("candidates are newest first", () => {
  const old = article("Viejo", { published_at: "2020-01-01T00:00:00Z" });
  const recent = article("Reciente", { published_at: "2026-12-14T00:00:00Z" });
  assert.deepEqual(candidatesOf([old, recent]).map((item) => item.title), ["Reciente", "Viejo"]);
});

test("novedades counts the articles of the last 7 days, including the ones without image", () => {
  const articles = [...Array.from({ length: 5 }, (_, i) => article(`Nuevo ${i}`)), article("Sin imagen", { featured_image: null }), article("Antiguo", { published_at: "2026-11-01T00:00:00Z" })];
  const block = buildHomeBlocks({ articles, categories, now }).find((item) => item.id === "novedades");
  assert.equal(block.title, "Novedades de esta semana");
  assert.equal(block.note, "6 recursos nuevos en los últimos 7 días");
});

test("the seasonal block uses the month and Madrid time", () => {
  assert.equal(madridMonth(new Date("2026-12-31T23:30:00Z")), 1);
  const articles = [...Array.from({ length: 5 }, (_, i) => article(`Villancicos de Navidad ${i}`)), article("Sumas")];
  const block = buildHomeBlocks({ articles, categories, now }).find((item) => item.id === "temporada");
  assert.equal(block.title, "Especial Navidad");
  assert.equal(block.items.length, 5);
  assert.equal(block.href, "/buscar?q=navidad");
  assert.equal(Object.keys(SEASONS).length, 12);
});

test("courses become tabs with the articles of each course", () => {
  const articles = [...Array.from({ length: 4 }, (_, i) => article(`Fichas de 1.º ${i}`, { courses: [1] })), ...Array.from({ length: 4 }, (_, i) => article(`Fichas de 2.º ${i}`, { courses: [1, 2] }))];
  const assignments = new Map(articles.map((item) => [item.slug, ["primaria"]]));
  const trimmed = trimBlocks(buildHomeBlocks({ articles, assignments, categories, now }));
  const block = trimmed.find((item) => item.id === "cursos");
  assert.deepEqual(block.tabs.map((tab) => tab.label), ["1.º", "2.º"]);
  assert.equal(block.tabs[1].href, "/primaria/?curso=2");
  assert.equal(block.tabs[0].items.length, 8);
});

test("the course tabs ignore Infantil articles and are not shown without Primaria articles", () => {
  const infantil = Array.from({ length: 6 }, (_, i) => article(`Infantil con curso ${i}`, { courses: [1] }));
  const shared = Array.from({ length: 4 }, (_, i) => article(`Compartida ${i}`, { courses: [1] }));
  const assignments = new Map([...infantil.map((item) => [item.slug, ["infantil"]]), ...shared.map((item) => [item.slug, ["infantil", "primaria"]])]);
  const tab = trimBlocks(buildHomeBlocks({ articles: [...infantil, ...shared], assignments, categories, now })).find((item) => item.id === "cursos").tabs[0];
  assert.deepEqual(tab.items.map((item) => item.title).sort(), shared.map((item) => item.title).sort());
  const onlyInfantil = new Map(infantil.map((item) => [item.slug, ["infantil"]]));
  assert.equal(trimBlocks(buildHomeBlocks({ articles: infantil, assignments: onlyInfantil, categories, now })).some((item) => item.id === "cursos"), false);
});

test("categories use the assignments and subjects without enough articles are dropped", () => {
  const articles = Array.from({ length: 6 }, (_, i) => article(`Ficha ${i}`));
  const assignments = new Map(articles.map((item, i) => [item.slug, i < 5 ? ["fichas-imprimibles", "lengua"] : ["matematicas"]]));
  const trimmed = trimBlocks(buildHomeBlocks({ articles, assignments, categories, now }));
  assert.equal(trimmed.find((item) => item.id === "imprimibles").items.length, 5);
  assert.deepEqual(trimmed.find((item) => item.id === "materias").tabs.map((tab) => tab.label), ["Lengua"]);
});

test("series group titles that only differ in the final number", () => {
  assert.equal(seriesKey("Tangram animales II"), seriesKey("Tangram animales 3"));
  const list = candidatesOf([article("Tangram animales 1"), article("Tangram animales 2"), article("Tangram animales III"), article("Sumas con llevadas"), article("Otra ficha 1"), article("Otra ficha 2")]);
  const series = seriesOf(list);
  assert.equal(series.length, 1);
  assert.equal(series[0].title, "Tangram animales");
  assert.equal(series[0].badge, "3 fichas");
});

test("trimBlocks drops broken images, keeps eight and hides blocks that are left too short", () => {
  const articles = Array.from({ length: 12 }, (_, i) => article(`Comprensión lectora ${i}`));
  const blocks = buildHomeBlocks({ articles, categories, now });
  const broken = new Set(blocks.find((item) => item.id === "lectura").items.slice(0, 2).map((item) => item.featured_image));
  const lectura = trimBlocks(blocks, broken).find((item) => item.id === "lectura");
  assert.equal(lectura.items.length, 8);
  assert.ok(lectura.items.every((item) => !broken.has(item.featured_image)));
  const all = new Set(imageUrls(blocks));
  assert.equal(trimBlocks(blocks, all).length, 0);
});

test("imageUrls lists every image once", () => {
  const articles = Array.from({ length: 10 }, (_, i) => article(`Ficha ${i}`));
  const urls = imageUrls(buildHomeBlocks({ articles, categories, now }));
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.length <= 10);
});
