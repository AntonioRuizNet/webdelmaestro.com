import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/forms.js", import.meta.url), "utf8");
const { validateSubmission, adminpanelBody, cleanSecret, visitorIp, createLimiter } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const valid = (extra = {}) => ({ form: "contacto", name: "Ana", email: "ana@example.com", message: "Hola, quería hacer una consulta.", privacyAccepted: true, sourcePath: "/primaria/", startedAt: 1700000000000, ...extra });

test("accepts a valid contact form and trims the values", () => {
  const { value } = validateSubmission(valid({ name: "  Ana  ", message: "  Hola, quería preguntar algo.  " }));
  assert.equal(value.name, "Ana");
  assert.equal(value.message, "Hola, quería preguntar algo.");
  assert.equal(value.sourcePath, "/primaria/");
});

test("reports the first invalid field with a message in Spanish", () => {
  assert.equal(validateSubmission(valid({ form: "otro" })).field, "form");
  assert.equal(validateSubmission(valid({ name: " " })).field, "name");
  assert.equal(validateSubmission(valid({ email: "ana@" })).field, "email");
  assert.equal(validateSubmission(valid({ message: "corto" })).field, "message");
  assert.equal(validateSubmission(valid({ privacyAccepted: "true" })).field, "privacyAccepted");
  assert.match(validateSubmission(valid({ email: "x" })).error, /correo/);
  assert.equal(validateSubmission(null).field, "form");
});

test("a filled honeypot is flagged as spam and not as an error", () => {
  assert.deepEqual(validateSubmission(valid({ website: "http://spam.example" })), { spam: true });
});

test("the error form needs a valid sheet slug and keeps its title", () => {
  assert.equal(validateSubmission(valid({ form: "error-ficha" })).field, "form");
  assert.equal(validateSubmission(valid({ form: "error-ficha", articleSlug: "a b<script>" })).field, "form");
  const { value } = validateSubmission(valid({ form: "error-ficha", articleSlug: "/fichas/palabras-con-dr/", articleTitle: "Palabras con dr" }));
  assert.equal(value.articleSlug, "fichas/palabras-con-dr");
  assert.equal(value.articleTitle, "Palabras con dr");
});

test("an invalid source path falls back to the home", () => {
  assert.equal(validateSubmission(valid({ sourcePath: "https://evil.example" })).value.sourcePath, "/");
});

test("builds the AdminPanel body for the contact form", () => {
  const body = adminpanelBody(validateSubmission(valid()).value, "site_x");
  assert.deepEqual(body, { siteKey: "site_x", formName: "contacto", name: "Ana", email: "ana@example.com", fields: { subject: "Mensaje de contacto", message: "Hola, quería hacer una consulta." }, sourcePath: "/primaria/", antiSpam: { website: "", honeypot: "", startedAt: 1700000000000 } });
});

test("builds the AdminPanel body for the error form with the absolute URL of the sheet", () => {
  const body = adminpanelBody(validateSubmission(valid({ form: "error-ficha", articleSlug: "fichas/palabras-con-dr", articleTitle: "Palabras con dr" })).value, "site_x");
  assert.equal(body.formName, "error-ficha");
  assert.deepEqual(body.fields, { subject: "Aviso de error: Palabras con dr", message: "Hola, quería hacer una consulta.", articleUrl: "https://webdelmaestro.com/fichas/palabras-con-dr", articleTitle: "Palabras con dr" });
});

test("includes the visitor IP in the body only when it is known", () => {
  const value = validateSubmission(valid()).value;
  assert.equal(adminpanelBody(value, "site_x", "203.0.113.7").visitorIp, "203.0.113.7");
  assert.ok(!("visitorIp" in adminpanelBody(value, "site_x", "unknown")));
  assert.ok(!("visitorIp" in adminpanelBody(value, "site_x")));
  const error = adminpanelBody(validateSubmission(valid({ form: "error-ficha", articleSlug: "fichas/a" })).value, "site_x", "203.0.113.7");
  assert.equal(error.visitorIp, "203.0.113.7");
});

test("cleans the secret and picks the visitor IP like AdminPanel does", () => {
  assert.equal(cleanSecret(' "aps_abc"\n'), "aps_abc");
  assert.equal(visitorIp({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }, "10.0.0.1"), "1.2.3.4");
  assert.equal(visitorIp({ "x-forwarded-for": "6.6.6.6, 5.5.5.5" }, "10.0.0.1"), "5.5.5.5");
  assert.equal(visitorIp({}, "10.0.0.1"), "10.0.0.1");
});

test("the limiter allows five submissions per window and then recovers", () => {
  const limiter = createLimiter({ limit: 5, windowMs: 600000 });
  for (let i = 0; i < 5; i++) assert.equal(limiter.take("ip", 1000 + i), true);
  assert.equal(limiter.take("ip", 2000), false);
  assert.equal(limiter.take("other", 2000), true);
  assert.equal(limiter.take("ip", 1000 + 600001), true);
});
