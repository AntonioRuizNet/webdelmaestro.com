import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/aula.js", import.meta.url), "utf8");
const { courseJsonLd, courseMenu, duration, lessonBlocks, lockedRedirect, mailedCode, menuItem, nextStep, paragraphs, safeReturn, stageOf } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const lesson = (slug) => ({ slug, title: slug });
const course = { slug: "ia", title: "IA </script>", summary: "x", minutes: 90, modules: [{ slug: "uno", lessons: [lesson("a"), lesson("b")] }, { slug: "dos", lessons: [lesson("c")] }] };
const step = (completed, stage, passed = false) => nextStep(course, { completed, stage, passed }).url;

test("tras entrar solo se vuelve a páginas de Cursos", () => {
  for (const ok of ["/cursos", "/cursos/ia", "/cursos/ia/uno/a"]) assert.equal(safeReturn(ok), ok);
  for (const bad of ["//evil.example", "https://evil.example", "/cursos//evil", "/cursos/../login", "/cursos?x=1", ["/cursos"], undefined]) assert.equal(safeReturn(bad), "/cursos/mi-cuenta");
});
test("lee el enlace del correo y descarta los incompletos", () => {
  const token = "a".repeat(43);
  assert.deepEqual(mailedCode(`#correo=a%2Bb%40example.org&codigo=${token}`), { email: "a+b@example.org", token });
  for (const bad of ["", "#x", "#correo=a%40b.es", `#codigo=${token}`, "#correo=a%40b.es&codigo=corto"]) assert.equal(mailedCode(bad), null);
});
test("parte la teoría por títulos sin romper el HTML", () => {
  const blocks = lessonBlocks("<p>a<br>b</p><h2>✅ Sí</h2><ul><li>1</li></ul><h2><strong>❌️ No</strong></h2><p>x</p><h2>Paso</h2><div><h2>dentro</h2><img src=\"/a.png\"></div>");
  assert.deepEqual(blocks.map(({ kind, title, html, half }) => [kind, title, html, !!half]), [["intro", "", "<p>a<br>b</p>", false], ["good", "Sí", "<ul><li>1</li></ul>", true],
    ["bad", "<strong>No</strong>", "<p>x</p>", true], ["plain", "Paso", "<div><h2>dentro</h2><img src=\"/a.png\"></div>", false]]);
  assert.equal(lessonBlocks("<h2>✅ Solo</h2><p>x</p>")[1].half, undefined);
  assert.deepEqual(lessonBlocks(""), [{ kind: "intro", title: "", html: "" }]);
});
test("el menú marca lo hecho y no lleva el contenido", () => {
  const menu = courseMenu({ ...course, modules: course.modules.map((m) => ({ ...m, title: m.slug, lessons: m.lessons.map((l) => ({ ...l, theoryHtml: "SECRETO" })) })) }, { completed: ["0:1"], stage: 1, percent: 20, passed: false });
  assert.deepEqual(menu.modules[0].items.map(({ url, done }) => [url, done]), [["/cursos/ia/uno/a", false], ["/cursos/ia/uno/b", true], ["/cursos/ia/prueba-1", true]]);
  assert.ok(!JSON.stringify(menu).includes("SECRETO") && menu.percent === 20 && !menu.final.done);
  assert.equal(courseMenu({ ...course, modules: [] }, null).percent, 0);
});
test("solo se abre lo hecho y lo que toca", () => {
  const open = (entry, all) => { const menu = courseMenu(course, entry, all); return [...menu.modules.flatMap(({ items }) => items), menu.final].filter(({ locked }) => !locked).map(({ url }) => url.slice("/cursos/ia/".length)); };
  const entry = (completed, stage, extra = {}) => ({ completed, stage, percent: 0, passed: false, ...extra });
  assert.deepEqual(open(null), ["uno/a"]);
  assert.deepEqual(open(entry([], 0)), ["uno/a"]);
  assert.deepEqual(open(entry(["0:0"], 0)), ["uno/a", "uno/b"]);
  assert.deepEqual(open(entry(["0:0", "0:1"], 0)), ["uno/a", "uno/b", "prueba-1"]);
  assert.deepEqual(open(entry(["0:0", "0:1"], 1)), ["uno/a", "uno/b", "prueba-1", "dos/c"]);
  assert.deepEqual(open(entry(["0:0", "0:1", "1:0"], 2)), ["uno/a", "uno/b", "prueba-1", "dos/c", "prueba-2", "examen-final"]);
  // Inscripciones anteriores: se conserva lo leído.
  assert.deepEqual(open(entry(["0:1"], 0)), ["uno/a", "uno/b"]);
  assert.equal(open(null, true).length, 6);
  assert.equal(menuItem(courseMenu(course, null), "/cursos/ia/uno/b").locked, true);
  assert.equal(lockedRedirect(course, null).redirect.destination, "/cursos/ia/uno/a?bloqueada=1");
  assert.equal(lockedRedirect(course, entry(["0:0", "0:1"], 0)).redirect.destination, "/cursos/ia/prueba-1?bloqueada=1");
});
test("separa los avisos de la presentación", () => {
  assert.deepEqual(paragraphs("Uno\n\nℹ️ Ojo\n\n"), [{ text: "Uno", note: false }, { text: "Ojo", note: true }]);
});
test("reconoce las pruebas del curso", () => {
  assert.deepEqual(["prueba-1", "prueba-2", "examen-final", "prueba-3", "prueba-0", "uno"].map((part) => stageOf(part, 2)), [0, 1, 2, null, null, null]);
});
test("indica el paso siguiente", () => {
  assert.equal(step([], 0), "/cursos/ia/uno/a");
  assert.equal(step(["0:0"], 0), "/cursos/ia/uno/b");
  assert.equal(step(["0:0", "0:1"], 0), "/cursos/ia/prueba-1");
  // Lecciones atrasadas de inscripciones anteriores: se piden antes que la prueba.
  assert.equal(step(["1:0"], 1), "/cursos/ia/uno/a");
  assert.equal(step(["1:0"], 2), "/cursos/ia/uno/a");
  assert.equal(step(["0:0", "0:1", "1:0"], 2), "/cursos/ia/examen-final");
  assert.equal(step(["0:0", "1:0"], 3, true), "/cursos/ia/uno/b");
  assert.equal(step(["0:0", "0:1", "1:0"], 3, true), "/cursos/mi-cuenta");
});
test("los datos estructurados no pueden cerrar la etiqueta y la duración se lee bien", () => {
  assert.ok(!courseJsonLd(course).includes("</script>"));
  assert.ok(!courseJsonLd(course).includes("Offer"));
  assert.ok(courseJsonLd({ ...course, free: true }).includes('"isAccessibleForFree":true'));
  assert.deepEqual([duration(600), duration(90), duration(1), duration(0)], ["10 horas", "1 hora y 30 min", "1 min", ""]);
});
