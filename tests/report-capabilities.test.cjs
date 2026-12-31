const { test } = require("node:test");
const assert = require("node:assert/strict");
const { reportCapabilities, tools } = require("../report-capabilities.cjs");
test("declara galerías, asistente, encuestas y cursos y desactiva las demás capacidades", async () => {
  let body;
  const result = await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: "secret", ADMINPANEL_URL: "https://example.test" }, async (url, options) => { assert.equal(url.href, "https://example.test/api/v1/tools/capabilities"); body = JSON.parse(options.body); return { ok: true }; });
  assert.equal(result.ok, true);
  assert.deepEqual(body, { siteKey: "test", tools });
  assert.equal(tools.galleries, true);
  assert.equal(tools.assistant, true);
  assert.equal(tools.surveys, true);
  assert.equal(tools.courses, true);
  for (const [name, enabled] of Object.entries(tools)) if (!["galleries", "assistant", "surveys", "courses"].includes(name)) assert.equal(enabled, false);
});
test("no inicia una petición si faltan credenciales", async () => { const result = await reportCapabilities({}, () => { throw new Error("unexpected fetch"); }); assert.equal(result.ok, false); });
test("solo declara las claves que documenta AdminPanel", () => {
  assert.deepEqual(Object.keys(tools).sort(), ["assistant", "career", "courses", "galleries", "products", "projects", "quotes_orders", "reservations", "surveys"]);
});
test("si AdminPanel rechaza la declaración, indica el estado, su mensaje y la longitud del secreto", async () => {
  const result = await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: "secret" }, async () => ({ ok: false, status: 401, text: async () => '{"error":"No autorizado."}' }));
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'AdminPanel respondió con estado 401: {"error":"No autorizado."} (SITE_SECRET de 6 caracteres)');
  assert.ok(!result.reason.includes("secret"));
});
test("ignora espacios, saltos de línea y comillas alrededor de SITE_SECRET", async () => {
  for (const value of ["abc123\n", "  abc123 ", '"abc123"', "'abc123'"]) {
    let header;
    await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: value }, async (url, options) => { header = options.headers.Authorization; return { ok: true }; });
    assert.equal(header, "Bearer abc123");
  }
  const blank = await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: " \n" }, () => { throw new Error("unexpected fetch"); });
  assert.equal(blank.ok, false);
});
