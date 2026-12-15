import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/image-check.js", import.meta.url), "utf8");
const { findBrokenImages, clearImageCheckCache } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const hash = (letter) => letter.repeat(64);
const url = (letter) => `/imagenes/${hash(letter)}/ficha.jpg`;
const reply = (status, type = "image/jpeg") => ({ status, ok: status >= 200 && status < 300, headers: new Headers(type ? { "content-type": type } : {}), body: { cancel: async () => {} } });

test("marks as broken the images AdminPanel answers 404 or something that is not an image", async () => {
  clearImageCheckCache();
  const seen = [];
  const request = async (target) => { seen.push(target); return target.includes(hash("b")) ? reply(404, "application/json") : target.includes(hash("c")) ? reply(200, "text/html") : reply(200); };
  const broken = await findBrokenImages([url("a"), url("b"), url("c")], { request, base: "https://panel.test" });
  assert.deepEqual([...broken].sort(), [url("b"), url("c")]);
  assert.ok(seen.includes(`https://panel.test/api/media/${hash("a")}.jpg`));
});

test("a failed check does not hide the image and is not remembered", async () => {
  clearImageCheckCache();
  let calls = 0;
  const request = async () => { calls += 1; if (calls === 1) throw new Error("timeout"); return reply(503); };
  assert.equal((await findBrokenImages([url("d")], { request })).size, 0);
  assert.equal((await findBrokenImages([url("d")], { request })).size, 0);
  assert.equal(calls, 2);
});

test("results are cached and repeated URLs are checked once", async () => {
  clearImageCheckCache();
  let calls = 0;
  const request = async () => { calls += 1; return reply(404, ""); };
  assert.equal((await findBrokenImages([url("e"), url("e")], { request })).size, 1);
  assert.equal((await findBrokenImages([url("e")], { request })).size, 1);
  assert.equal(calls, 1);
});

test("an image that was fine is not asked again", async () => {
  clearImageCheckCache();
  let calls = 0;
  const request = async () => { calls += 1; return reply(200); };
  await findBrokenImages([url("f")], { request });
  await findBrokenImages([url("f")], { request });
  assert.equal(calls, 1);
});

test("never goes beyond the concurrency limit", async () => {
  clearImageCheckCache();
  let active = 0, max = 0;
  const request = async () => { active += 1; max = Math.max(max, active); await new Promise((done) => setTimeout(done, 5)); active -= 1; return reply(200); };
  await findBrokenImages("abcdefghijklmnop".split("").map(url), { request, concurrency: 4 });
  assert.equal(max, 4);
});

test("does not keep the page waiting beyond the deadline and still remembers late results", async () => {
  clearImageCheckCache();
  let finished = 0;
  const request = async (target) => { await new Promise((done) => setTimeout(done, target.includes(hash("a")) ? 400 : 5)); finished += 1; return reply(404, ""); };
  const started = Date.now();
  const broken = await findBrokenImages([url("a"), url("b")], { request, deadlineMs: 60 });
  assert.ok(Date.now() - started < 300, "waited past the deadline");
  assert.deepEqual([...broken], [url("b")]);
  await new Promise((done) => setTimeout(done, 500));
  assert.equal(finished, 2);
  assert.deepEqual([...await findBrokenImages([url("a")], { request: async () => { throw new Error("no debería preguntar"); } })], [url("a")]);
});

test("images served from this site (/uploads/...) are checked against the site itself", async () => {
  clearImageCheckCache();
  const seen = [];
  const request = async (target) => { seen.push(target); return target.endsWith("falta.webp") ? reply(404, "text/html") : reply(200, "image/webp"); };
  const broken = await findBrokenImages(["/uploads/falta.webp", "/uploads/existe.webp"], { request, own: "http://127.0.0.1:3000" });
  assert.deepEqual([...broken], ["/uploads/falta.webp"]);
  assert.deepEqual(seen.sort(), ["http://127.0.0.1:3000/uploads/existe.webp", "http://127.0.0.1:3000/uploads/falta.webp"]);
});
