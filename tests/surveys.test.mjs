import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../lib/surveys.js", import.meta.url), "utf8");
const { pickActiveSurvey, supportedQuestions, answersFromValues, missingRequired } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

const question = (extra = {}) => ({ id: "q1", type: "single", label: "¿Perfil?", required: true, options: [{ id: "a", label: "A" }], maxSelections: null, ...extra });
const survey = (extra = {}) => ({ slug: "s", title: "T", questions: [question()], acceptingResponses: true, availability: "open", startsAt: "2026-12-09T11:00:00.000Z", endsAt: "2027-02-01T19:00:00.000Z", publishedAt: "2026-12-09T13:00:00.000Z", ...extra });
const now = new Date("2026-12-10T10:00:00Z");

test("picks the survey that is open on the given date", () => {
  assert.equal(pickActiveSurvey([survey()], now).slug, "s");
});

test("ignores surveys that have not started, have ended or are not accepting responses", () => {
  assert.equal(pickActiveSurvey([survey()], new Date("2026-12-09T10:59:00Z")), null);
  assert.equal(pickActiveSurvey([survey()], new Date("2027-02-01T19:00:00Z")), null);
  assert.equal(pickActiveSurvey([survey({ acceptingResponses: false, availability: "closed" })], now), null);
  assert.equal(pickActiveSurvey([survey({ availability: "full" })], now), null);
  assert.equal(pickActiveSurvey([], now), null);
  assert.equal(pickActiveSurvey(undefined, now), null);
});

test("open-ended surveys stay active and the most recently started wins", () => {
  const list = [survey({ slug: "old", startsAt: "2026-01-01T00:00:00Z", endsAt: null }), survey({ slug: "new", startsAt: "2026-12-05T00:00:00Z" }), survey({ slug: "future", startsAt: "2027-01-01T00:00:00Z", endsAt: null })];
  assert.equal(pickActiveSurvey(list, now).slug, "new");
});

test("keeps only question types the page can draw and skips a survey with none", () => {
  const mixed = survey({ questions: [question(), question({ id: "q2", type: "video" })] });
  assert.deepEqual(pickActiveSurvey([mixed], now).questions.map((item) => item.id), ["q1"]);
  assert.equal(pickActiveSurvey([survey({ questions: [question({ type: "video" })] })], now), null);
  assert.equal(supportedQuestions([{ type: "nps" }, { type: "x" }, null]).length, 1);
});

test("builds the answers by question id and leaves out the empty ones", () => {
  const questions = [question({ id: "a", type: "single" }), question({ id: "b", type: "multiple" }), question({ id: "c", type: "rating" }), question({ id: "d", type: "text" }), question({ id: "e", type: "nps" }), question({ id: "f", type: "textarea" })];
  const values = { a: "o1", b: ["o1", "o2"], c: "4", d: "  hola ", e: "0", f: "   " };
  assert.deepEqual(answersFromValues(questions, values), { a: "o1", b: ["o1", "o2"], c: 4, d: "hola", e: 0 });
  assert.deepEqual(answersFromValues(questions, { b: [] }), {});
});

test("reports the first required question without an answer", () => {
  const questions = [question({ id: "a", label: "Uno" }), question({ id: "b", label: "Dos", required: false }), question({ id: "c", label: "Tres" })];
  assert.equal(missingRequired(questions, { a: "o1" }).label, "Tres");
  assert.equal(missingRequired(questions, { a: "o1", c: "o2" }), null);
});

test("a survey marked as not visible is never shown, even if it is open", () => {
  assert.equal(pickActiveSurvey([survey({ visible: false })], now), null);
  assert.equal(pickActiveSurvey([survey({ visible: "false" })], now), null);
  assert.equal(pickActiveSurvey([survey({ visible: 0 })], now), null);
});

test("visible surveys, and surveys that do not send the field, are shown", () => {
  assert.equal(pickActiveSurvey([survey({ visible: true })], now).slug, "s");
  assert.equal(pickActiveSurvey([survey()], now).slug, "s");
});

test("a hidden survey does not hide the visible one, even if it started later", () => {
  const list = [survey({ slug: "hidden", visible: false, startsAt: "2026-12-09T12:00:00Z" }), survey({ slug: "shown", visible: true, startsAt: "2026-12-09T11:00:00Z" })];
  assert.equal(pickActiveSurvey(list, now).slug, "shown");
});
