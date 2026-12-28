import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/courses.js", import.meta.url), "utf8");
const { availableCourses, coursesApplyTo, isPrimary, articlesOfCourse } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const article = (slug, courses, category = "primaria") => ({ slug, courses, category: { slug: category } });
const assignments = new Map([
  ["a", ["primaria", "lengua"]],
  ["b", ["infantil", "lengua"]],
  ["c", ["infantil", "primaria", "lengua"]],
]);

test("only Primaria has courses", () => {
  assert.equal(coursesApplyTo("primaria"), true);
  assert.equal(coursesApplyTo("lengua"), true);
  assert.equal(coursesApplyTo("infantil"), false);
  assert.equal(coursesApplyTo("familias"), false);
});

test("an article is from Primaria when it is assigned to Primaria, even if it is shared with Infantil", () => {
  assert.equal(isPrimary(article("a", [1]), assignments), true);
  assert.equal(isPrimary(article("b", [1]), assignments), false);
  assert.equal(isPrimary(article("c", [1]), assignments), true);
  assert.equal(isPrimary(article("sin-asignacion", [1]), assignments), false);
});

test("without assignments the main category decides", () => {
  assert.equal(isPrimary(article("x", [1], "primaria"), null), true);
  assert.equal(isPrimary(article("y", [1], "infantil"), null), false);
});

test("courses only count Primaria articles", () => {
  const list = [article("a", [2]), article("b", [1, 3]), article("c", [4])];
  assert.deepEqual(availableCourses(list, assignments), [2, 4]);
  assert.deepEqual(availableCourses([article("b", [1])], assignments), []);
});

test("choosing a course returns only the Primaria articles of that course", () => {
  const list = [article("a", [2]), article("b", [2]), article("c", [2, 3])];
  assert.deepEqual(articlesOfCourse(list, 2, assignments).map((item) => item.slug), ["a", "c"]);
  assert.deepEqual(articlesOfCourse(list, 1, assignments), []);
});
