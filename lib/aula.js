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

// Qué toca ahora: la primera lección sin leer de los módulos abiertos; si no quedan, la prueba.
export function nextStep(course, entry) {
  const lesson = lessonList(course).find(({ key }) => !entry.completed.includes(key));
  if (lesson && lesson.m <= entry.stage) return { url: lesson.url, label: entry.completed.length ? `Continuar: ${lesson.lesson.title}` : "Empezar la primera lección" };
  if (entry.passed) return { url: "/cursos/mi-cuenta", label: "Ver mi diploma" };
  return { url: testUrl(course.slug, entry.stage, course.modules.length), label: entry.stage === course.modules.length ? "Hacer el examen final" : `Hacer la prueba del módulo ${entry.stage + 1}` };
}

// Temario para el menú lateral: títulos, direcciones, lo que ya está hecho y lo que sigue bloqueado.
// Se abre lo hecho y lo que toca ahora (nextStep). Sin empezar el curso, solo la primera lección.
// `all` lo abre todo: si no se ha podido leer el progreso, no se castiga a quien ya había avanzado.
export function courseMenu(course, entry, all = false) {
  const total = course.modules.length, now = entry ? nextStep(course, entry).url : lessonList(course)[0]?.url;
  const item = (title, url, done) => ({ title, url, done, locked: !all && !done && url !== now });
  return { title: course.title, url: courseUrl(course.slug), coverUrl: course.coverUrl || null, percent: entry ? entry.percent : 0,
    modules: course.modules.map((module, m) => ({ title: module.title, slug: module.slug, summary: module.summary || "", items: [
      ...module.lessons.map((lesson, l) => item(lesson.title, lessonUrl(course.slug, module.slug, lesson.slug), !!entry?.completed.includes(`${m}:${l}`))),
      item(`Prueba del módulo ${m + 1}`, testUrl(course.slug, m, total), !!entry && entry.stage > m)] })),
    final: item("Examen final", testUrl(course.slug, total, total), !!entry?.passed) };
}
export const menuItem = (menu, url) => [...menu.modules.flatMap(({ items }) => items), menu.final].find((item) => item.url === url);
// Página bloqueada: se lleva a la que toca, con un aviso (CourseLayout).
export const lockedRedirect = (course, entry) => ({ redirect: { destination: `${entry ? nextStep(course, entry).url : lessonList(course)[0].url}?bloqueada=1`, permanent: false } });

// Parte la teoría por sus títulos 2. "✅" y "❌" al principio de un título eligen el recuadro verde o rojo;
// dos seguidos van en paralelo. Un título dentro de otra etiqueta no parte nada: dejaría el HTML mal cerrado.
export function lessonBlocks(html) {
  const blocks = [{ kind: "intro", title: "", html: "" }], source = String(html || "");
  let depth = 0, from = 0, heading = -1;
  for (const tag of source.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    const name = tag[2].toLowerCase(), end = tag.index + tag[0].length;
    if (/^(img|br|hr|col|input|source|wbr)$/.test(name)) continue;
    if (!tag[1]) {
      if (name === "h2" && depth === 0) { blocks.at(-1).html += source.slice(from, tag.index); heading = end; }
      depth++;
    } else {
      depth--;
      if (name === "h2" && depth === 0 && heading >= 0) {
        const [, open, mark, rest] = /^((?:<[^>]+>|\s)*)(?:(✅|❌)\uFE0F?\s*)?([^]*)$/.exec(source.slice(heading, tag.index));
        blocks.push({ kind: mark === "✅" ? "good" : mark === "❌" ? "bad" : "plain", title: open + rest, html: "" });
        from = end; heading = -1;
      }
    }
  }
  blocks.at(-1).html += source.slice(from);
  for (let i = 1; i < blocks.length - 1; i++) if (blocks[i].kind !== "plain" && blocks[i + 1].kind !== "plain") { blocks[i].half = blocks[i + 1].half = true; i++; }
  return blocks;
}

// Párrafos de la presentación; los que empiezan por "ℹ️" son avisos.
export const paragraphs = (text) => String(text || "").split(/\n{2,}/).map((part) => part.trim()).filter(Boolean).map((part) => { const plain = part.replace(/^ℹ\uFE0F?\s*/, ""); return { text: plain, note: plain !== part }; });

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
