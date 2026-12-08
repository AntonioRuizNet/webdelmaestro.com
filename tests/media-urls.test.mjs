import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/media-urls.js", import.meta.url), "utf8");
const { localMediaUrl, localizeMediaHtml, mediaSlug } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const H1 = "d98d242d2157c8caa83785e9850e0a33fcde1056f3562dae51be86102b5c54f0";
const H2 = "d602a185c7c309fcfac3d096fb9bbb3c0099ed9bdf0443c8ff8265ed4578642a";
const panel = (hash, query = "") => `https://adminpanel.antonioruiz.net/api/media/${hash}.jpg${query}`;

test("builds descriptive names without accents", () => {
  assert.equal(mediaSlug("Números para imprimir- tamaño mediano"), "numeros-para-imprimir-tamano-mediano");
  assert.equal(mediaSlug("  ", "Fichas &amp; juegos"), "fichas-juegos");
  assert.equal(mediaSlug(""), "imagen");
});

test("moves a cover image to the site domain and drops Jetpack parameters", () => {
  assert.equal(localMediaUrl(panel(H1, "?resize=700%2C350&ssl=1"), "Números para imprimir"), `/imagenes/${H1}/numeros-para-imprimir.jpg`);
  assert.equal(localMediaUrl(`/api/media/${H1}.png`, "Logo"), `/imagenes/${H1}/logo.png`);
  assert.equal(localMediaUrl("https://media.webdelmaestro.com/uploads/2019/09/a.jpg", "x"), "https://media.webdelmaestro.com/uploads/2019/09/a.jpg");
  assert.equal(localMediaUrl(null, "x"), null);
});

test("rewrites src and srcset of every image using its alt text", () => {
  const html = `<p>Hola</p><img src="${panel(H1, "?resize=683%2C483")}" alt="numeros para imprimir- tamaño mediano" srcset="${panel(H2, "?resize=300%2C212&amp;ssl=1")} 300w, ${panel(H2, "?w=1124&amp;ssl=1")} 1124w" sizes="100vw">`;
  const out = localizeMediaHtml(html, "Números para imprimir");
  assert.equal(out, `<p>Hola</p><img src="/imagenes/${H1}/numeros-para-imprimir-tamano-mediano.jpg" alt="numeros para imprimir- tamaño mediano" srcset="/imagenes/${H2}/numeros-para-imprimir-tamano-mediano.jpg 300w, /imagenes/${H2}/numeros-para-imprimir-tamano-mediano.jpg 1124w" sizes="100vw">`);
});

test("images without alt and links to images use the article title", () => {
  const html = `<a href="${panel(H1)}"><img alt="" src="${panel(H2, "?fit=400%2C281&amp;ssl=1")}"/></a>`;
  assert.equal(localizeMediaHtml(html, "Tangram caballo"), `<a href="/imagenes/${H1}/tangram-caballo.jpg"><img alt="" src="/imagenes/${H2}/tangram-caballo.jpg"/></a>`);
});

test("leaves other content and PDFs untouched", () => {
  const html = `<a href="https://adminpanel.antonioruiz.net/api/media/${H1}.pdf">PDF</a><img src="https://example.com/a.jpg" alt="x">`;
  assert.equal(localizeMediaHtml(html, "x"), html);
});

test("accepts an AdminPanel origin with a port", () => {
  assert.equal(localMediaUrl(`http://localhost:4555/api/media/${H1}.jpg`, "Logo"), `/imagenes/${H1}/logo.jpg`);
});

test("also rewrites newer uploads named with a UUID", () => {
  const id = "f74257ba-a9a3-45cc-a117-c00fcbe64db4";
  assert.equal(localMediaUrl(`https://adminpanel.antonioruiz.net/api/media/${id}.webp`, "Cómo hacer un resumen"), `/imagenes/${id}/como-hacer-un-resumen.webp`);
});
