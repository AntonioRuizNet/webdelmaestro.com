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

export function paginateCategory(articles, slug, rawPage, pageSize = 12, assignments = null, filters = []) {
  const value = rawPage === undefined ? "1" : rawPage;
  if (typeof value !== "string") return null;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const page = Number(value);
  if (!Number.isSafeInteger(page)) return null;
  const matching = articles.filter((article) => {
    const assigned = assignments ? (assignments.get(article.slug) || []) : [article.category?.slug];
    return [slug, ...filters].every((item) => assigned.includes(item));
  })
    .slice().sort((a, b) => String(b.published_at || "").localeCompare(String(a.published_at || "")) || a.slug.localeCompare(b.slug));
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  if (page > pages) return null;
  return { page, pages, total: matching.length, articles: matching.slice((page - 1) * pageSize, page * pageSize) };
}

export function categoryFilterCounts(articles, base, filters, categories, assignments) {
  return Object.fromEntries(categories.map(({ slug }) => {
    const required = [base, ...filters.filter((filter) => filter !== slug), ...(filters.includes(slug) ? [] : [slug])];
    return [slug, articles.filter((article) => required.every((item) => (assignments.get(article.slug) || []).includes(item))).length];
  }));
}

export function categoryPageUrl(slug, filters = [], page = 1) {
  const params = new URLSearchParams();
  filters.forEach((filter) => params.append("filter", filter));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `${categoryPath(slug)}${query ? `?${query}` : ""}`;
}
