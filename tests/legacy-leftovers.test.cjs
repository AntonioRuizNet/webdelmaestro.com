const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const vm = require("node:vm");
const source = readFileSync("lib/cleanPostWidgets.js", "utf8").replace('import { JSDOM } from "jsdom";', 'const { JSDOM } = require("jsdom");').replace("export function cleanPostWidgets", "function cleanPostWidgets") + "\nmodule.exports = { cleanPostWidgets };";
const context = { module: { exports: {} }, require: createRequire(__filename) };
vm.runInNewContext(source, context);
const { cleanPostWidgets } = context.module.exports;

const author = '<a href="https://webdelmaestro.com/author/admin/">aruiz</a>';

test("retira la firma antigua (autor, fecha y comentarios) sin tocar lo que sigue", () => {
  const html = `<h1>T</h1>\t${author}17 agosto, 2024<i></i><a href="https://webdelmaestro.com/t/#respond">0</a> Texto suelto <hr><a href="/a.pdf">PDF</a>`;
  const result = cleanPostWidgets(html);
  assert.doesNotMatch(result, /aruiz|agosto|#respond/);
  assert.match(result, /<h1>T<\/h1>/);
  assert.match(result, /Texto suelto <hr><a href="\/a\.pdf">PDF<\/a>/);
});

test("conserva un enlace de autor que no va seguido de la fecha", () => {
  const html = `<p>Escrito por ${author}, maestra.</p><p>El 17 agosto, 2024 empezó.</p>`;
  assert.equal(cleanPostWidgets(html), html);
});

test("retira la lista de etiquetas antigua", () => {
  const html = '<p>Texto</p> Etiquetas<ul><li><a href="https://webdelmaestro.com/tag/numeros/">numeros</a></li>\n<li><a href="https://webdelmaestro.com/tag/moldes/">moldes</a></li></ul>';
  const result = cleanPostWidgets(html);
  assert.doesNotMatch(result, /Etiquetas|\/tag\//);
  assert.match(result, /<p>Texto<\/p>/);
});

test("conserva una lista propia que viene después de la palabra Etiquetas", () => {
  const html = ' Etiquetas<ul><li>Recorta las etiquetas</li><li><a href="https://webdelmaestro.com/tag/x/">x</a></li></ul>';
  assert.match(cleanPostWidgets(`<p>a</p>${html}`), /Recorta las etiquetas/);
});

test("quita los H1 repetidos y conserva los que dicen otra cosa o llevan imagen o enlace", () => {
  const html = '<h1>Mi título</h1><p>a</p><h1> mi  título </h1><h1>Otra sección</h1><h1>Mi título<img src="/x.jpg"></h1><h1><a href="/d.pdf">Mi título</a></h1>';
  assert.equal(cleanPostWidgets(html), '<h1>Mi título</h1><p>a</p><h1>Otra sección</h1><h1>Mi título<img src="/x.jpg"></h1><h1><a href="/d.pdf">Mi título</a></h1>');
});
