import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/seo.js", import.meta.url), "utf8");
const { metaDescription, articleJsonLd, mainImage, headingWithTitle } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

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

test("the embedded H1 shows the article title", () => {
  const body = '<h1 class="entry">3 fichas para trabajar las descripciones</h1><p>Texto</p>';
  assert.equal(headingWithTitle(body, "Ficha para describir <dinosaurios> & más"), '<h1 class="entry">Ficha para describir &lt;dinosaurios&gt; &amp; más</h1><p>Texto</p>');
  assert.equal(headingWithTitle("<h1>Viejo</h1>", "Precio $& $1"), "<h1>Precio $&amp; $1</h1>");
});

test("leaves the body untouched when the H1 already says the title or there is no H1", () => {
  const same = "<h1><strong>N&uacute;meros</strong>  para imprimir</h1><p>x</p>";
  assert.equal(headingWithTitle(same, "Números para imprimir"), same);
  assert.equal(headingWithTitle("<p>sin encabezado</p>", "Título"), "<p>sin encabezado</p>");
});

test("keeps an H1 that is the title plus a subtitle", () => {
  const body = "<h1>Ergonomía en el aula: el impacto de la comodidad</h1>";
  assert.equal(headingWithTitle(body, "Ergonomía en el aula"), body);
});

test("keeps the H1 when the title is empty or an archive label", () => {
  const body = "<h1>Encabezado bueno</h1>";
  for (const title of ["", "  ", "Etiqueta: fichas", "Categoría: Lengua"]) assert.equal(headingWithTitle(body, title), body);
});

test("removes later H1 copies of the replaced heading and keeps other H1", () => {
  const body = "<h1>Viejo</h1><p>a</p><h1>Viejo</h1><h1>Otra sección</h1>";
  assert.equal(headingWithTitle(body, "Nuevo"), "<h1>Nuevo</h1><p>a</p><h1>Otra sección</h1>");
});

test("drops the glued subheading from an automatic extract", () => {
  const body = "<h1>Ficha</h1><h2>Dinosaurs</h2>\nDibuja una colección de dinosaurios previamente extinguidos. Usa verde, café, amarillo y azul para darles vida.\n<b>Dibuja</b>\n<b>Describe</b>";
  const meta = "Dinosaurs Dibuja una colección de dinosaurios previamente extinguidos. Usa verde, café, amarillo y azul para darles vida. Dibuja Describe";
  assert.equal(metaDescription({ meta_description: meta, body }), "Dibuja una colección de dinosaurios previamente extinguidos. Usa verde, café, amarillo y azul para darles vida.");
});

test("stops the extract before the next subheading", () => {
  const body = "<h2>Aprender los colores</h2><p>Enseñar los colores puede ser una experiencia enriquecedora.</p><h3>Exploración con arte</h3><p>Una de las maneras más efectivas es pintar.</p>";
  const meta = "Aprender los colores Enseñar los colores puede ser una experiencia enriquecedora. Exploración con arte Una de las maneras […]";
  assert.equal(metaDescription({ meta_description: meta, body }), "Enseñar los colores puede ser una experiencia enriquecedora.");
});

test("keeps a written description even if it starts like a subheading", () => {
  const body = "<h2>Tangram</h2><p>Siete piezas para recortar.</p>";
  const meta = "Tangram Descubre cómo usarlo en clase con plantillas para imprimir.";
  assert.equal(metaDescription({ meta_description: meta, body }), meta);
});
