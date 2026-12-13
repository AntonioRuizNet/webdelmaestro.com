const RESERVED = new Set(["api", "buscar", "generador", "login", "register", "forgot-password", "reset-password", "aviso-legal", "politica-de-cookies", "politica-de-privacidad", "sitemap.xml", "_next"]);
export const STAGE_SLUGS = ["infantil", "primaria", "familias"];

export function categoryPath(slug) {
  return `/${encodeURIComponent(slug)}/`;
}

export function validCategory(category) {
  return category && typeof category.name === "string" && category.name.trim() &&
    typeof category.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.slug);
}

export function categoryConflict(slug, articles) {
  if (RESERVED.has(slug)) return "reserved";
  if (articles.some((article) => article.slug.replace(/^\/+|\/+$/g, "") === slug)) return "article";
  return null;
}

export const FILTER_GROUPS = [
  ["etapa", "Etapa educativa", ["Infantil", "Primaria", "Familias"]],
  ["materia", "Materia / Área", ["Matemáticas", "Lengua", "Inglés", "Ciencias", "Arte", "Educación Física"]],
  ["tipo", "Tipo de recurso", ["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"]],
];

// Devuelve una función slug -> clave de grupo. Lo que no está en un grupo fijo va a "categorias".
export function filterGroupResolver(categories = []) {
  const byName = new Map(FILTER_GROUPS.flatMap(([key, , names]) => names.map((name) => [name.toLocaleLowerCase("es"), key])));
  const bySlug = new Map(categories.map((item) => [item.slug, (typeof item.name === "string" && byName.get(item.name.toLocaleLowerCase("es"))) || "categorias"]));
  return (slug) => bySlug.get(slug) || "categorias";
}

// La categoría base (etapa) es obligatoria; dentro de un mismo grupo los filtros se suman (O)
// y entre grupos distintos se encadenan (Y).
function matchesFilters(assigned, base, filters, groupOf) {
  if (!assigned.includes(base)) return false;
  const byGroup = new Map();
  filters.forEach((filter) => {
    const key = groupOf(filter);
    byGroup.set(key, [...(byGroup.get(key) || []), filter]);
  });
  return [...byGroup.values()].every((options) => options.some((option) => assigned.includes(option)));
}

// Fecha (AAAA-MM-DD) en hora de España, para saber qué se ha publicado "hoy".
function madridDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function countPublishedToday(articles, now = new Date()) {
  const today = madridDay(now);
  return articles.filter((article) => article.published_at && madridDay(article.published_at) === today).length;
}

export function categoryArticles(articles, slug, assignments, filters, groupOf) {
  return articles.filter((article) => {
    const assigned = assignments ? (assignments.get(article.slug) || []) : [article.category?.slug];
    return matchesFilters(assigned, slug, filters, groupOf);
  });
}

export function paginateCategory(articles, slug, rawPage, pageSize = 12, assignments = null, filters = [], groupOf = filterGroupResolver(), now = new Date()) {
  const value = rawPage === undefined ? "1" : rawPage;
  if (typeof value !== "string") return null;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const page = Number(value);
  if (!Number.isSafeInteger(page)) return null;
  const matching = categoryArticles(articles, slug, assignments, filters, groupOf).sort((a, b) => String(b.published_at || "").localeCompare(String(a.published_at || "")) || a.slug.localeCompare(b.slug));
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  if (page > pages) return null;
  return { page, pages, total: matching.length, today: countPublishedToday(matching, now), articles: matching.slice((page - 1) * pageSize, page * pageSize) };
}

// Para cada opción: recursos de la etapa base que cumplen los filtros de los demás grupos y esa opción.
export function categoryFilterCounts(articles, base, filters, categories, assignments, groupOf = filterGroupResolver(categories)) {
  return Object.fromEntries(categories.map(({ slug }) => {
    const group = groupOf(slug);
    const required = [...filters.filter((filter) => groupOf(filter) !== group), slug];
    return [slug, articles.filter((article) => matchesFilters(assignments.get(article.slug) || [], base, required, groupOf)).length];
  }));
}

export function categoryPageUrl(slug, filters = [], page = 1, course = null) {
  const params = new URLSearchParams();
  filters.forEach((filter) => params.append("filter", filter));
  if (course !== null) params.set("curso", String(course));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `${categoryPath(slug)}${query ? `?${query}` : ""}`;
}
