import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/seo.js", import.meta.url), "utf8");
const { metaDescription, articleJsonLd, mainImage } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const generic = "Números para imprimir - Descarga Recursos educativos y material didáctico para niños/as de Infantil y Primaria.";

test("keeps a real description", () => {
  assert.equal(metaDescription({ meta_description: "Plantillas de números grandes para recortar." }), "Plantillas de números grandes para recortar.");
});

test("replaces the generic WordPress description with article text", () => {
  const body = `<h2>Números</h2><p><img src="x.jpg"></p><p>Plantillas de n&uacute;meros del 0 al 9 en tres tama&ntilde;os para decorar el aula, recortar y trabajar el conteo.</p>`;
  const out = metaDescription({ title: "Números", meta_description: generic, excerpt: "", body });
  assert.equal(out, "Plantillas de números del 0 al 9 en tres tamaños para decorar el aula, recortar y trabajar el conteo.");
  assert.ok(metaDescription({ meta_description: generic, body: `<p>${"palabra ".repeat(60)}</p>` }).length <= 155);
});

test("falls back to the title when there is no text", () => {
  assert.match(metaDescription({ title: "Tangram caballo", meta_description: generic, body: "<p></p>" }), /^Tangram caballo:/);
});

test("builds Article and BreadcrumbList with absolute image URLs", () => {
  const post = { title: "Números </script>", featured_image: "/imagenes/abc/numeros.jpg", published_at: "2019-09-22T16:14:03Z" };
  const json = articleJsonLd(post, "https://webdelmaestro.com/numeros", "Desc");
  assert.ok(!json.includes("</script>"));
  const [article, breadcrumb] = JSON.parse(json)["@graph"];
  assert.equal(article["@type"], "Article");
  assert.deepEqual(article.image, ["https://webdelmaestro.com/imagenes/abc/numeros.jpg"]);
  assert.equal(article.datePublished, "2019-09-22T16:14:03.000Z");
  assert.equal(breadcrumb.itemListElement.length, 2);
});

test("main image skips avatars", () => {
  assert.equal(mainImage({ body: '<img src="https://secure.gravatar.com/a"><img src="/imagenes/a/b.jpg">' }), "https://webdelmaestro.com/imagenes/a/b.jpg");
});

test("breadcrumb includes the category when there is one", () => {
  const [, breadcrumb] = JSON.parse(articleJsonLd({ title: "T" }, "https://webdelmaestro.com/t", "D", { name: "Lengua", href: "/lengua/" }))["@graph"];
  assert.deepEqual(breadcrumb.itemListElement.map((item) => [item.position, item.name]), [[1, "Inicio"], [2, "Lengua"], [3, "T"]]);
  assert.equal(breadcrumb.itemListElement[1].item, "https://webdelmaestro.com/lengua/");
});
