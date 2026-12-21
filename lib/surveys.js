// Encuestas de AdminPanel: cuál mostrar en la portada y cómo preparar las respuestas.
// Las respuestas se envían directamente desde el navegador a AdminPanel; la web no las guarda.

const TYPES = ["single", "multiple", "text", "textarea", "rating", "nps"];

export const supportedQuestions = (questions) => (Array.isArray(questions) ? questions : []).filter((question) => question && TYPES.includes(question.type));

// Encuesta abierta en la fecha dada: iniciada, sin terminar y aceptando respuestas. Si hay varias,
// la que empezó más recientemente. Los tipos de pregunta desconocidos se ignoran.
export function pickActiveSurvey(surveys, now = new Date()) {
  const time = now.getTime();
  const started = (survey) => Date.parse(survey.startsAt || survey.publishedAt || "") || 0;
  const candidates = (Array.isArray(surveys) ? surveys : [])
    .filter((survey) => survey && survey.slug && survey.acceptingResponses === true && survey.availability === "open")
    // "visible" lo controla el negocio en AdminPanel: solo lo desactivado de forma expresa oculta la encuesta.
    .filter((survey) => ![false, 0, "false", "0"].includes(survey.visible))
    .filter((survey) => !survey.startsAt || Date.parse(survey.startsAt) <= time)
    .filter((survey) => !survey.endsAt || time < Date.parse(survey.endsAt))
    .map((survey) => ({ ...survey, questions: supportedQuestions(survey.questions) }))
    .filter((survey) => survey.questions.length > 0)
    .sort((a, b) => started(b) - started(a));
  return candidates[0] || null;
}

const has = (value) => (Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== "");

// Respuestas para enviar: clave = id de pregunta; las vacías no se envían.
export function answersFromValues(questions, values) {
  const answers = {};
  for (const question of questions) {
    const value = values[question.id];
    if (!has(value)) continue;
    answers[question.id] = question.type === "rating" || question.type === "nps" ? Number(value) : question.type === "text" || question.type === "textarea" ? String(value).trim() : value;
  }
  return answers;
}

export const missingRequired = (questions, values) => questions.find((question) => question.required && !has(values[question.id])) || null;

// Solo servidor: lista de encuestas publicadas, si AdminPanel permite mostrarlas.
const base = () => process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net";
let cached;
let expires = 0;

async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  return response.ok ? response.json() : null;
}

export async function getActiveSurvey(now = new Date()) {
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) return null;
  if (!cached || Date.now() >= expires) {
    try {
      const root = `${base()}/api/v1/public/${encodeURIComponent(siteKey)}`;
      const tools = await readJson(`${root}/tools`);
      // La decisión de mostrar encuestas la toma AdminPanel (/tools), no el código.
      const surveys = tools?.tools?.surveys === true ? (await readJson(`${root}/surveys`))?.surveys : [];
      if (!Array.isArray(surveys)) return null;
      cached = { root, surveys };
      expires = Date.now() + 60000;
    } catch { return null; }
  }
  const survey = pickActiveSurvey(cached.surveys, now);
  if (!survey) return null;
  const { slug, title, description, questions, thankYouMessage, collectContact, oneResponsePerVisitor, showResults } = survey;
  return { slug, title: title || "", description: description || "", questions, thankYouMessage: thankYouMessage || "", collectContact: collectContact === true, oneResponsePerVisitor: oneResponsePerVisitor !== false, showResults: showResults === true, endpoint: `${cached.root}/surveys/${encodeURIComponent(slug)}` };
}
