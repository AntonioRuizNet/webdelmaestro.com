// Cursos: direcciones y reglas comunes al servidor y al navegador. Aquí no hay secretos (ver lib/aula-server.js).
// No confundir con lib/courses.js, que son los cursos de Primaria (1.º a 6.º) de los artículos.

export const SITE_URL = "https://webdelmaestro.com";
export const LEVELS = { inicial: "Inicial", intermedio: "Intermedio", avanzado: "Avanzado" };

export const courseUrl = (slug) => `/cursos/${slug}`;
export const lessonUrl = (course, module, lesson) => `/cursos/${course}/${module}/${lesson}`;
export const testUrl = (course, stage, modules) => `/cursos/${course}/${stage === modules ? "examen-final" : `prueba-${stage + 1}`}`;
export const accessUrl = (back, mode) => `/cursos/acceso?${new URLSearchParams({ ...(mode ? { modo: mode } : {}), volver: back })}`;

// "prueba-2" → 1; "examen-final" → número de módulos; null si no es una prueba de este curso.
export function stageOf(part, modules) {
  if (part === "examen-final") return modules;
  const number = Number(/^prueba-([1-9]\d?)$/.exec(part)?.[1]);
  return number >= 1 && number <= modules ? number - 1 : null;
}

// Tras entrar solo se vuelve a páginas de Cursos: una dirección externa serviría para engañar al visitante.
export const safeReturn = (value) => (typeof value === "string" && /^\/cursos(\/[a-z0-9-]+){0,3}$/.test(value) ? value : "/cursos/mi-cuenta");

export const PASSWORD_MIN = 9; // El mismo mínimo que exige AdminPanel.
// Enlace del correo de verificación: los datos van tras la almohadilla y no llegan a ningún servidor.
export function mailedCode(hash) {
  const data = new URLSearchParams(hash.replace(/^#/, "")), email = data.get("correo"), token = data.get("codigo");
  return email && email.length <= 254 && /^[\w-]{43}$/.test(token || "") ? { email, token } : null;
}

// Todas las lecciones en orden, con su módulo y su clave "módulo:lección" (la que usa AdminPanel).
export const lessonList = (course) => course.modules.flatMap((module, m) => module.lessons.map((lesson, l) => ({ key: `${m}:${l}`, m, l, module, lesson, url: lessonUrl(course.slug, module.slug, lesson.slug) })));

// Qué toca ahora: la primera lección pendiente del módulo en el que está; si no quedan, su prueba.
export function nextStep(course, entry) {
  const lessons = lessonList(course);
  const pending = lessons.filter(({ key }) => !entry.completed.includes(key));
  const lesson = pending.find(({ m }) => m === entry.stage) || (entry.passed || entry.stage === course.modules.length ? pending[0] : null);
  if (lesson) return { url: lesson.url, label: entry.completed.length ? `Continuar: ${lesson.lesson.title}` : "Empezar la primera lección" };
  if (entry.passed) return { url: "/cursos/mi-cuenta", label: "Ver mi diploma" };
  return { url: testUrl(course.slug, entry.stage, course.modules.length), label: entry.stage === course.modules.length ? "Hacer el examen final" : `Hacer la prueba del módulo ${entry.stage + 1}` };
}

export function duration(minutes) {
  if (!(minutes > 0)) return "";
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours} ${hours === 1 ? "hora" : "horas"}`, rest && `${rest} min`].filter(Boolean).join(" y ");
}
export const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

export function courseJsonLd(course) {
  const url = SITE_URL + courseUrl(course.slug);
  const provider = { "@type": "Organization", name: "Web del Maestro", url: `${SITE_URL}/` };
  return JSON.stringify({ "@context": "https://schema.org", "@graph": [
    { "@type": "Course", "@id": `${url}#course`, url, name: course.title, description: course.seoDescription || course.summary, inLanguage: "es", isAccessibleForFree: course.free === true, provider,
      ...(course.coverUrl ? { image: [new URL(course.coverUrl, SITE_URL).href] } : {}),
      ...(course.free === true ? { offers: { "@type": "Offer", price: 0, priceCurrency: "EUR", category: "Free" } } : {}),
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", ...(course.minutes > 0 ? { courseWorkload: `PT${course.minutes}M` } : {}) } },
    { "@type": "BreadcrumbList", itemListElement: [["Inicio", "/"], ["Cursos", "/cursos"], [course.title, courseUrl(course.slug)]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + path })) },
  ] }).replace(/</g, "\\u003c"); // El texto del curso no puede cerrar la etiqueta <script>.
}
