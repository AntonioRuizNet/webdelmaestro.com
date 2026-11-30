const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const vm = require("node:vm");
const source = readFileSync("lib/cleanPostWidgets.js", "utf8").replace('import { JSDOM } from "jsdom";', 'const { JSDOM } = require("jsdom");').replace("export function cleanPostWidgets", "function cleanPostWidgets") + "\nmodule.exports = { cleanPostWidgets };";
const context = { module: { exports: {} }, require: createRequire(__filename) };
vm.runInNewContext(source, context);
const { cleanPostWidgets } = context.module.exports;
test("organiza autora y navegación y elimina compartir y categorías heredadas", () => {
 const input = '<p>Texto principal</p><img src="/author.jpg"><a href="https://webdelmaestro.com/author/maria/">María</a><p><a href="https://example.com/">María</a> –<br>Maestra.</p><h3>Compárteme:</h3><ul><li><a href="?share=facebook">Haz clic para compartir en Facebook</a></li></ul> Categorías <ul><li>Matemáticas</li></ul> Artículo anterior <h2><a href="/anterior">Recurso anterior</a></h2> Artículo siguiente <h2><a href="/siguiente">Recurso siguiente</a></h2>';
 const result = cleanPostWidgets(input);
 assert.match(result, /Texto principal/); assert.match(result, /post-author-card/); assert.match(result, /Maestra\./); assert.match(result, /post-adjacent-links/); assert.match(result, /Recurso anterior/); assert.match(result, /Recurso siguiente/); assert.doesNotMatch(result, /share=facebook|Categorías|Matemáticas|Compárteme/);
});
