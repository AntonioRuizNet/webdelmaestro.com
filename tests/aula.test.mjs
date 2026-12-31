import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/aula.js", import.meta.url), "utf8");
const { courseJsonLd, duration, mailedCode, nextStep, safeReturn, stageOf } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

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
test("reconoce las pruebas del curso", () => {
  assert.deepEqual(["prueba-1", "prueba-2", "examen-final", "prueba-3", "prueba-0", "uno"].map((part) => stageOf(part, 2)), [0, 1, 2, null, null, null]);
});
test("indica el paso siguiente", () => {
  assert.equal(step([], 0), "/cursos/ia/uno/a");
  assert.equal(step(["0:0"], 0), "/cursos/ia/uno/b");
  assert.equal(step(["0:0", "0:1"], 0), "/cursos/ia/prueba-1");
  // Lecciones atrasadas: no frenan la prueba, pero se piden antes del examen y del diploma.
  assert.equal(step(["1:0"], 1), "/cursos/ia/prueba-2");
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
