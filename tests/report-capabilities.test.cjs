const { test } = require("node:test");
const assert = require("node:assert/strict");
const { reportCapabilities, tools } = require("../report-capabilities.cjs");
test("declara galerías, asistente y encuestas y desactiva las demás capacidades", async () => {
  let body;
  const result = await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: "secret", ADMINPANEL_URL: "https://example.test" }, async (url, options) => { assert.equal(url.href, "https://example.test/api/v1/tools/capabilities"); body = JSON.parse(options.body); return { ok: true }; });
  assert.equal(result.ok, true);
  assert.deepEqual(body, { siteKey: "test", tools });
  assert.equal(tools.galleries, true);
  assert.equal(tools.assistant, true);
  assert.equal(tools.surveys, true);
  for (const [name, enabled] of Object.entries(tools)) if (!["galleries", "assistant", "surveys"].includes(name)) assert.equal(enabled, false);
});
test("no inicia una petición si faltan credenciales", async () => { const result = await reportCapabilities({}, () => { throw new Error("unexpected fetch"); }); assert.equal(result.ok, false); });
test("solo declara las claves que documenta AdminPanel", () => {
  assert.deepEqual(Object.keys(tools).sort(), ["assistant", "career", "galleries", "products", "projects", "quotes_orders", "reservations", "surveys"]);
});
test("si AdminPanel rechaza la declaración, indica el estado y su mensaje", async () => {
  const result = await reportCapabilities({ SITE_KEY: "test", SITE_SECRET: "secret" }, async () => ({ ok: false, status: 400, text: async () => '{"error":"Solicitud inválida."}' }));
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'AdminPanel respondió con estado 400: {"error":"Solicitud inválida."}');
  assert.ok(!result.reason.includes("secret"));
});
