// Bloques de artículos de la portada (novedades, temporada, cursos, imprimibles, materias, series y lectura).
// Solo elige artículos: las imágenes rotas se descartan después (ver lib/image-check.js y trimBlocks).

export const DISPLAY = 8;
const MIN_ITEMS = 4;

const normalize = (text) => String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const time = (article) => Date.parse(article.published_at || "") || 0;
const newestFirst = (a, b) => time(b) - time(a) || a.slug.localeCompare(b.slug);

// Hay artículos importados con fecha 1970 (sin fecha real): no cuentan como novedades.
export const hasDate = (article) => time(article) >= Date.parse("2000-01-01");

export function candidatesOf(articles) {
  return (Array.isArray(articles) ? articles : [])
    .filter((article) => article?.slug && article.featured_image && hasDate(article) && !article.slug.startsWith("educacion/"))
    .sort(newestFirst);
}

const inCategory = (list, assignments, slug) => list.filter((article) => (assignments ? assignments.get(article.slug) || [] : [article.category?.slug]).includes(slug));
const matching = (list, pattern, { titleOnly = false } = {}) => list.filter((article) => pattern.test(normalize(titleOnly ? article.title : `${article.title} ${article.excerpt || ""}`)));

export const madridMonth = (now) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", month: "numeric" }).format(now));

// Un especial por mes: título, palabra para buscar más y patrón (sin tildes) para elegir artículos.
export const SEASONS = {
  1: ["Reyes Magos e invierno", "reyes", /\b(reyes|invierno|nieve|dia de la paz)\b/],
  2: ["Carnaval y San Valentín", "carnaval", /\b(carnaval|disfraz\w*|san valentin|corazon\w*)\b/],
  3: ["Primavera y Día del Padre", "primavera", /\b(primavera|dia del padre|flores)\b/],
  4: ["Pascua y Día del Libro", "pascua", /\b(pascua|semana santa|dia del libro|primavera)\b/],
  5: ["Día de la Madre y la familia", "madre", /\b(dia de la madre|madre|familia\w*|flores)\b/],
  6: ["Fin de curso y verano", "verano", /\b(verano|vacaciones|fin de curso|playa|despedida)\b/],
  7: ["Verano", "verano", /\b(verano|vacaciones|playa)\b/],
  8: ["Vuelta al cole", "vuelta al cole", /\b(vuelta al cole|inicio de curso|primer dia)\b/],
  9: ["Vuelta al cole y otoño", "otoño", /\b(vuelta al cole|otono|inicio de curso|primer dia)\b/],
  10: ["Otoño y Halloween", "otoño", /\b(otono|halloween|castana\w*|calabaza\w*|hojas)\b/],
  11: ["Otoño y derechos del niño", "otoño", /\b(otono|castana\w*|derechos del nino|dia del nino|hojas)\b/],
  12: ["Especial Navidad", "navidad", /\b(navidad|navideno\w*|villancico\w*|nochebuena|papa noel|belen|reyes magos)\b/],
};

// "Tangram animales II" y "Tangram animales 3" son de la misma serie.
export const seriesKey = (title) => normalize(title).replace(/\(?\b(\d+|[ivx]+)\)?\s*$/, "").replace(/[^a-z0-9]+/g, " ").trim();
const seriesTitle = (title) => String(title || "").replace(/\s*\(?\b(\d+|[IVXivx]+)\)?\s*$/, "").replace(/[\s:–—-]+$/, "").trim();

export function seriesOf(list, { min = 3 } = {}) {
  const groups = new Map();
  for (const article of list) {
    const key = seriesKey(article.title);
    if (key.length >= 8) groups.set(key, [...(groups.get(key) || []), article]);
  }
  // `list` ya viene de más nuevo a más antiguo: el primero de cada grupo es el más reciente.
  return [...groups.values()].filter((group) => group.length >= min).map((group) => ({ ...group[0], title: seriesTitle(group[0].title) || group[0].title, badge: `${group.length} fichas` }));
}

const defaultHrefs = { category: (slug) => `/${slug}/`, course: (slug, course) => `/${slug}/?curso=${course}`, search: (q) => `/buscar?q=${encodeURIComponent(q)}` };
const SUBJECTS = ["Lengua", "Matemáticas", "Ciencias", "Inglés", "Arte"];

// Devuelve los bloques con unos cuantos candidatos de más para poder descartar imágenes rotas.
export function buildHomeBlocks({ articles, assignments = null, categories = [], now = new Date(), hrefs = defaultHrefs, extra = 2 } = {}) {
  const list = candidatesOf(articles);
  const take = (items) => items.slice(0, DISPLAY + extra);
  const category = (name) => categories.find((item) => normalize(item.name) === normalize(name));
  const blocks = [];

  const weekAgo = now.getTime() - 7 * 864e5;
  const week = (Array.isArray(articles) ? articles : []).filter((article) => hasDate(article) && time(article) >= weekAgo).length;
  blocks.push({ id: "novedades", icon: "zap", title: week >= MIN_ITEMS ? "Novedades de esta semana" : "Últimas novedades", note: week >= MIN_ITEMS ? `${week} recursos nuevos en los últimos 7 días` : null, items: take(list) });

  const season = SEASONS[madridMonth(now)];
  if (season) blocks.push({ id: "temporada", icon: "calendar", title: season[0], href: hrefs.search(season[1]), items: take(matching(list, season[2])) });

  // Los cursos son solo de Primaria: un artículo de Infantil con curso no cuenta.
  const primaria = category("Primaria");
  if (primaria) {
    const primary = inCategory(list, assignments, primaria.slug);
    const courseTabs = [1, 2, 3, 4, 5, 6].map((course) => ({ id: `curso-${course}`, label: `${course}.º`, href: hrefs.course(primaria.slug, course), items: take(primary.filter((article) => article.courses?.includes(course))) }));
    blocks.push({ id: "cursos", icon: "course", title: "Por curso de Primaria", tabs: courseTabs });
  }

  const printables = category("Fichas imprimibles");
  if (printables) blocks.push({ id: "imprimibles", icon: "print", title: "Fichas para imprimir", href: hrefs.category(printables.slug), items: take(inCategory(list, assignments, printables.slug)) });

  const subjectTabs = SUBJECTS.map((name) => category(name)).filter(Boolean).map((item) => ({ id: `materia-${item.slug}`, label: item.name, href: hrefs.category(item.slug), items: take(inCategory(list, assignments, item.slug)) }));
  blocks.push({ id: "materias", icon: "subject", title: "Por materia", tabs: subjectTabs });

  blocks.push({ id: "series", icon: "series", title: "Series completas", items: take(seriesOf(list)) });
  blocks.push({ id: "lectura", icon: "reading", title: "Comprensión lectora", href: hrefs.search("comprensión lectora"), items: take(matching(list, /\b(comprension|lecturas?|cuento)\b/, { titleOnly: true })) });
  return blocks;
}

// Quita las imágenes rotas, deja DISPLAY por bloque y descarta los bloques o pestañas con muy pocos artículos.
export function trimBlocks(blocks, broken = new Set(), { display = DISPLAY, min = MIN_ITEMS } = {}) {
  const good = (items = []) => items.filter((item) => !broken.has(item.featured_image)).slice(0, display);
  return blocks.flatMap((block) => {
    if (block.tabs) {
      const tabs = block.tabs.map((tab) => ({ ...tab, items: good(tab.items) })).filter((tab) => tab.items.length >= min);
      return tabs.length ? [{ ...block, tabs }] : [];
    }
    const items = good(block.items);
    return items.length >= min ? [{ ...block, items }] : [];
  });
}

export const imageUrls = (blocks) => [...new Set(blocks.flatMap((block) => [...(block.items || []), ...(block.tabs || []).flatMap((tab) => tab.items)]).map((item) => item.featured_image))];
