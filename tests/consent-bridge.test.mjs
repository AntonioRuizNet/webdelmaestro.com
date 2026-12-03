import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/consent-bridge.js", import.meta.url), "utf8");
const { startConsentBridge, analyticsAllowed, consentModeFromTcf, GA_BOOTSTRAP } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const KEY = "clave";
const STORAGE = `adminpanel_consent_${KEY}`;

// Entorno de navegador mínimo con un aviso de Google simulado.
function setup({ config = { enabled: true, policyVersion: "3" }, tcf = true } = {}) {
  const store = new Map();
  const events = [];
  let listener = null;
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  globalThis.fetch = async () => ({ ok: true, json: async () => config });
  globalThis.window = { dispatchEvent: (event) => events.push(event), __tcfapi: tcf ? (command, version, callback) => { if (command === "addEventListener") listener = callback; } : undefined };
  globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
  return { store, events, fire: (tcData) => listener?.({ listenerId: 1, ...tcData }, true), hasListener: () => Boolean(listener) };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
const all = { 1: true, 2: true, 3: true, 4: true, 7: true, 8: true, 9: true, 10: true };

test("maps Google's answer to Analytics consent mode", () => {
  assert.deepEqual(consentModeFromTcf({ purpose: { consents: all } }), { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" });
  assert.deepEqual(consentModeFromTcf({ purpose: { consents: {} } }), { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  assert.equal(consentModeFromTcf({ purpose: { consents: { 1: true } } }).analytics_storage, "denied");
  assert.match(GA_BOOTSTRAP, /G-J0M0G5CRTG/);
  assert.ok(GA_BOOTSTRAP.indexOf("'consent','default'") < GA_BOOTSTRAP.indexOf("'config'"), "el consentimiento por defecto va antes de la configuración");
});

test("analytics needs purposes 1, 8 and 9", () => {
  assert.equal(analyticsAllowed({ purpose: { consents: all } }), true);
  assert.equal(analyticsAllowed({ purpose: { consents: { 1: true, 8: true } } }), false);
  assert.equal(analyticsAllowed({ purpose: { consents: {} } }), false);
});

test("waits for the Google answer, stores it for AdminPanel and then loads the tracker", async () => {
  const env = setup();
  let ready = 0;
  startConsentBridge(KEY, () => ready++);
  await tick();
  assert.ok(env.hasListener());
  env.fire({ gdprApplies: true, eventStatus: "cmpuishown" });
  assert.equal(ready, 0, "no carga el tracker mientras el aviso está abierto");
  env.fire({ gdprApplies: true, eventStatus: "useractioncomplete", purpose: { consents: all } });
  assert.equal(ready, 1);
  const saved = JSON.parse(env.store.get(STORAGE));
  assert.equal(saved.version, "3");
  assert.equal(saved.analytics, true);
});

test("a rejection is stored as analytics: false", async () => {
  const env = setup();
  let ready = 0;
  startConsentBridge(KEY, () => ready++);
  await tick();
  env.fire({ gdprApplies: true, eventStatus: "tcloaded", purpose: { consents: {} } });
  assert.equal(ready, 1);
  assert.equal(JSON.parse(env.store.get(STORAGE)).analytics, false);
});

test("a later change is stored and announced like AdminPanel does", async () => {
  const env = setup();
  let ready = 0;
  startConsentBridge(KEY, () => ready++);
  await tick();
  env.fire({ gdprApplies: true, eventStatus: "tcloaded", purpose: { consents: all } });
  env.fire({ gdprApplies: true, eventStatus: "useractioncomplete", purpose: { consents: {} } });
  assert.equal(ready, 1);
  assert.equal(JSON.parse(env.store.get(STORAGE)).analytics, false);
  assert.equal(env.events.length, 1);
  assert.equal(env.events[0].type, "adminpanel:consent-changed");
  assert.deepEqual(env.events[0].detail, { necessary: true, analytics: false });
});

test("outside Europe the tracker loads untouched and shows its own banner", async () => {
  const env = setup();
  let ready = 0;
  startConsentBridge(KEY, () => ready++);
  await tick();
  env.fire({ gdprApplies: false, eventStatus: "tcloaded", purpose: { consents: {} } });
  assert.equal(ready, 1);
  assert.equal(env.store.get(STORAGE), undefined);
});

test("if AdminPanel consent is disabled the tracker loads untouched", async () => {
  const env = setup({ config: { enabled: false } });
  let ready = 0;
  startConsentBridge(KEY, () => ready++);
  await tick();
  assert.equal(ready, 1);
  assert.equal(env.hasListener(), false);
});
