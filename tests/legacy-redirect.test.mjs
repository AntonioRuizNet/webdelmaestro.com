import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/legacy-redirect.js", import.meta.url), "utf8");
const { legacyRedirect } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const articles = new Set(["educacion/material-santillana", "la-comunicacion", "dibujos-para-recortar", "fichas/sentido-del-gusto/ejemplos", "palabras-con-ñ", "tablas-de-multiplicar"]);
const find = (slug) => (articles.has(slug) ? slug : null);

test("redirige al mismo contenido", () => {
  assert.equal(legacyRedirect("/la-comunicacion/amp/", find), "/la-comunicacion");
  assert.equal(legacyRedirect("/dibujos-para-recortar/avion-para-recortar", find), "/dibujos-para-recortar");
  assert.equal(legacyRedirect("/educacion/la-comunicacion", find), "/la-comunicacion");
  assert.equal(legacyRedirect("/educacion/la-comunicacion/amp", find), "/la-comunicacion");
  assert.equal(legacyRedirect("/primer-ciclo/tablas-de-multiplicar", find), "/tablas-de-multiplicar");
  assert.equal(legacyRedirect("/educacion/material-santillana/material-santillana-6", find), "/educacion/material-santillana");
  assert.equal(legacyRedirect("/fichas/sentido-del-gusto/ejemplos/imagen-1", find), "/fichas/sentido-del-gusto/ejemplos");
  assert.equal(legacyRedirect("/palabras-con-%C3%B1/amp", find), `/${encodeURI("palabras-con-ñ")}`);
});

test("sin artículo equivalente no redirige", () => {
  assert.equal(legacyRedirect("/fichas/sentido-del-olfato", find), null, "no hay coincidencias aproximadas");
  assert.equal(legacyRedirect("/la-comunicacion", find), null, "no redirige a sí mismo");
  assert.equal(legacyRedirect("/amp", find), null);
  assert.equal(legacyRedirect("/a/b/c/dibujos-para-recortar-x", find), null, "solo sube un nivel");
});
