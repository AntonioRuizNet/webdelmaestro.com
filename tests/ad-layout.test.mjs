import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/ad-layout.js", import.meta.url), "utf8");
const { splitForAds } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const para = (n, w = 50) => Array.from({ length: n }, (_, i) => `<p>${Array.from({ length: w }, () => `palabra${i}`).join(" ")}</p>`).join("");

test("short article (~400 words) gets one ad after the introduction", () => {
  const html = `<h2>Intro</h2>${para(8)}`; // 400 palabras
  const chunks = splitForAds(html);
  assert.equal(chunks.length, 2);
  assert.equal(chunks.join(""), html, "no se pierde ni se altera contenido");
  assert.match(chunks[0], /<\/p>$/);
});

test("prefers placing the ad right before a heading", () => {
  const html = `<h2>Uno</h2>${para(1, 30)}${para(1, 30)}<h2>Dos</h2><p>Estos son los pasos:</p>${para(3, 30)}<h2>Tres</h2>${para(4, 30)}`;
  const chunks = splitForAds(html);
  assert.equal(chunks.length, 2);
  assert.match(chunks[1], /^<h2>Tres<\/h2>/, "el anuncio no separa una introducción de sus pasos");
  assert.equal(chunks.join(""), html);
});

test("long article gets ads every ~350 words, at most three", () => {
  const html = para(60); // 3000 palabras
  const chunks = splitForAds(html);
  assert.equal(chunks.length, 4);
  assert.equal(chunks.join(""), html);
});

test("very short article gets no in-text ad", () => {
  assert.equal(splitForAds(para(3)).length, 1);
  assert.equal(splitForAds("").length, 1);
});

test("never cuts inside a container", () => {
  const html = `${para(1)}<div class="widget">${para(10)}</div>${para(4)}`;
  const chunks = splitForAds(html);
  for (const chunk of chunks) {
    assert.equal((chunk.match(/<div/g) || []).length, (chunk.match(/<\/div>/g) || []).length, "cada trozo tiene sus div completos");
  }
  assert.equal(chunks.join(""), html);
});

test("leaves enough content after the last ad", () => {
  const html = para(3, 40); // 120 palabras: primer corte posible tras 80, pero quedarían < 100 después
  assert.equal(splitForAds(html).length, 1);
});
