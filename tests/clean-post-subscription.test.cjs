const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const vm = require("node:vm");
const source = readFileSync("lib/cleanPostWidgets.js", "utf8").replace('import { JSDOM } from "jsdom";', 'const { JSDOM } = require("jsdom");').replace("export function cleanPostWidgets", "function cleanPostWidgets") + "\nmodule.exports = { cleanPostWidgets };";
const context = { module: { exports: {} }, require: createRequire(__filename) };
vm.runInNewContext(source, context);
const { cleanPostWidgets } = context.module.exports;

test("retira el bloque de suscripción sin borrar el contenido cercano", () => {
  const html = '<p>Contenido del artículo.</p><p>Suscríbete y recibe las últimas entradas en tu correo electrónico.</p><p>Escribe tu correo electrónico...</p><p>Suscribirse</p><p>Otro párrafo del artículo.</p>';
  const result = cleanPostWidgets(html);
  assert.match(result, /Contenido del artículo/);
  assert.match(result, /Otro párrafo del artículo/);
  assert.doesNotMatch(result, /Suscríbete|Suscribirse|Escribe tu correo/);
});
test("retira un formulario de suscripción asociado", () => {
  const html = '<p>Texto conservado</p><p>Suscríbete y recibe las últimas entradas en tu correo electrónico.</p><form><input type="email"><button>Suscribirse</button></form><p>Final conservado</p>';
  const result = cleanPostWidgets(html);
  assert.match(result, /Texto conservado/);
  assert.match(result, /Final conservado/);
  assert.doesNotMatch(result, /<form|Suscribirse|Suscríbete/);
});
