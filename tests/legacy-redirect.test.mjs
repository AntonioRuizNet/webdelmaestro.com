import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/legacy-redirect.js", import.meta.url), "utf8");
const { legacyRedirect, panelRedirect, sheetTopicRedirect, truncatedRedirect } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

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

test("AdminPanel redirects lead only to a published article", () => {
  const redirects = new Map([["cmo-formarte-en-espaa", "como-formarte-en-espana"], ["fichas/ñu", "fichas/animales-con-n"], ["borrador-antiguo", "borrador"]]);
  const published = new Map([["como-formarte-en-espana", "como-formarte-en-espana"], ["fichas/animales-con-n", "fichas/animales-con-n"]]);
  const slugOf = (slug) => published.get(slug) || null;
  assert.equal(panelRedirect("/cmo-formarte-en-espaa/", redirects, slugOf), "/como-formarte-en-espana");
  assert.equal(panelRedirect("fichas/%C3%B1u", redirects, slugOf), "/fichas/animales-con-n");
  assert.equal(panelRedirect("borrador-antiguo", redirects, slugOf), null, "unpublished destination");
  assert.equal(panelRedirect("otra", redirects, slugOf), null);
  assert.equal(panelRedirect("otra", undefined, slugOf), null);
});

test("old category and tag archives lead to the current category", async () => {
  const { taxonomyRedirect } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  assert.equal(taxonomyRedirect("/tercer-ciclo"), "/primaria/");
  assert.equal(taxonomyRedirect("/primer-ciclo/ingles/"), "/primaria/?filter=ingles");
  assert.equal(taxonomyRedirect("/primer-ciclo/matematicas-primer-ciclo/operaciones-basicas"), "/primaria/?filter=matematicas");
  assert.equal(taxonomyRedirect("/segundo-ciclo/lengua-segundo-ciclo"), "/primaria/?filter=lengua");
  assert.equal(taxonomyRedirect("/segundo-ciclo/conocimiento-del-medio-segundo-ciclo/las-huellas-del-pasado"), "/primaria/?filter=ciencias");
  assert.equal(taxonomyRedirect("/educacion-artistica"), "/arte-manualidades/");
  assert.equal(taxonomyRedirect("/infantil/conocimiento-del-entorno"), "/infantil/?filter=ciencias");
  assert.equal(taxonomyRedirect("/tag/tabla-del-6-para-colorear"), "/tablas-multiplicar-imprimir-jugar");
  assert.equal(taxonomyRedirect("/neae/atencion-y-concentracion"), null, "sin categoría equivalente");
  assert.equal(taxonomyRedirect("/educacion/sumas-y-restas-llevando-4"), null);
  assert.equal(taxonomyRedirect("/tag/otra-etiqueta"), null);
  assert.equal(taxonomyRedirect("/infantil"), null, "las categorías actuales no se tocan");
});
test("July slugs lead to their topic and only unambiguous broken addresses are redirected", () => {
  const topics = (topic) => topic === "fichas/autobiografia";
  assert.equal(sheetTopicRedirect("fichas/autobiografia/que-es-una-autobiografia", topics), "/fichas/autobiografia");
  assert.equal(sheetTopicRedirect("fichas/otro/tema", topics), null);
  assert.equal(sheetTopicRedirect("fichas/autobiografia", topics), null);
  const published = (slug) => (slug === "simetria-ninos-primaria" ? slug : null);
  assert.equal(truncatedRedirect("simetria-ninos-primarial", published), "/simetria-ninos-primaria");
  assert.equal(truncatedRedirect("relieve-", published), null);
  assert.equal(truncatedRedirect("tipospalan", published), null);
});
