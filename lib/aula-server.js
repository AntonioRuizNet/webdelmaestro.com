// Cursos, solo servidor: lectura del catálogo, sesión del alumno y llamadas a AdminPanel con SITE_SECRET.
import { cleanSecret, visitorIp } from "@/lib/forms";
import { localMediaUrl, localizeMediaHtml } from "@/lib/media-urls";

export const panelUrl = () => process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net";
const COOKIE = "wdm_cursos";
const TOKEN = /^[\w-]{43}$/;
export const UNAVAILABLE = "Cursos no está disponible en este momento. Inténtalo de nuevo más tarde.";

// Caché breve en memoria: una publicación tarda como mucho un minuto en verse. Los fallos no se guardan.
const cache = new Map();
async function cached(key, load) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = load();
  cache.set(key, { value, expires: Date.now() + 60000 });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  try { return await value; } catch (error) { cache.delete(key); throw error; }
}
async function readPublic(path) {
  if (!process.env.SITE_KEY) return null;
  const response = await fetch(`${panelUrl()}/api/v1/public/${encodeURIComponent(process.env.SITE_KEY)}/${path}`, { signal: AbortSignal.timeout(10000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar cursos`);
  return response.json();
}

// La decisión de mostrar Cursos la toma AdminPanel (/tools), no el código. Ante la duda, no se muestra.
export const coursesEnabled = () => cached("tools", () => readPublic("tools")).then((data) => data?.tools?.courses === true, () => false);

const localize = (course) => ({ ...course, coverUrl: localMediaUrl(course.coverUrl, course.coverAlt || course.title),
  ...(Array.isArray(course.modules) ? { modules: course.modules.map((module) => ({ ...module, lessons: module.lessons.map((lesson) => ({ ...lesson, theoryHtml: localizeMediaHtml(lesson.theoryHtml, lesson.title) })) })) } : {}) });

export async function getCatalog(page = 1) {
  const data = await cached(`page:${page}`, () => readPublic(`courses?page=${page}`));
  return { courses: (data?.courses || []).map(localize), hasMore: data?.hasMore === true };
}
export async function getCourse(slug) {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  const data = await cached(`course:${slug}`, () => readPublic(`courses?slug=${slug}`));
  return data && localize(data);
}

export function readSession(req) {
  const token = req.cookies?.[COOKIE];
  return token && TOKEN.test(token) ? token : null;
}
const secure = () => (process.env.NODE_ENV === "production" ? "; Secure" : "");
export const clearSession = (res) => res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
export function saveSession(res, { session, maxAge }) {
  if (!TOKEN.test(session)) throw new Error("Sesión no válida");
  res.setHeader("Set-Cookie", `${COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.min(Number(maxAge) || 0, 604800)}${secure()}`);
}

// Llama a la API de alumnado. Devuelve la respuesta tal cual; nunca se registran datos personales ni credenciales.
export async function callPanel(req, action, fields = {}) {
  const secret = cleanSecret(process.env.SITE_SECRET), session = readSession(req);
  if (!process.env.SITE_KEY || !secret) throw new Error("Faltan SITE_KEY o SITE_SECRET");
  return fetch(new URL("/api/v1/courses", panelUrl()), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}`, ...(session ? { "X-Learner-Session": session } : {}) },
    body: JSON.stringify({ ...fields, siteKey: process.env.SITE_KEY, action, visitorIp: visitorIp(req.headers, req.socket?.remoteAddress) }),
    signal: AbortSignal.timeout(20000),
  });
}
// Lectura con la sesión del visitante para las páginas: null si no hay sesión o no existe lo pedido.
export async function readPersonal(req, res, action, fields) {
  if (!readSession(req)) return null;
  const response = await callPanel(req, action, fields);
  if (response.ok) return response.json();
  const error = (await response.json().catch(() => null))?.error || "";
  if (response.status === 401 && /sesión/i.test(error)) { clearSession(res); req.cookies[COOKIE] = ""; }
  else if (response.status !== 404) throw new Error(`AdminPanel: error ${response.status} al consultar el progreso`);
  return null;
}

// Curso y progreso del visitante. Quien sigue una edición anterior o retirada ve el contenido de la suya.
export async function loadCourse({ req, res, params }) {
  if (!await coursesEnabled()) return null;
  let entry = null, failed = false;
  let course = await getCourse(params.curso);
  try {
    entry = await readPersonal(req, res, "progress", { course: params.curso });
    if (entry && (!entry.current || !course)) {
      const own = await readPersonal(req, res, "progress", { course: params.curso, content: true });
      if (own?.content) { const { content, ...rest } = own; entry = rest; course = { ...localize(content), old: true }; }
    }
  } catch (error) { console.error(`[cursos] ${error.message}`); entry = null; failed = true; }
  if (!course) return null;
  return { course, entry, failed, signedIn: !!readSession(req) };
}
