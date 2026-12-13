const ADMINPANEL_URL = process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net";
import { normalizeCourses } from "@/lib/courses";
import { validCategory } from "@/lib/category-utils";
import { localMediaUrl, localizeMediaHtml } from "@/lib/media-urls";
export function panelMediaUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  if (value.startsWith("/api/media/")) return new URL(value, ADMINPANEL_URL).href;
  return value;
}

let pendingArticles;
let cachedArticles;
let cacheExpiresAt = 0;
let cachedCategories;
let pendingCategories;
let categoriesExpireAt = 0;
let cachedAssignments;
let pendingAssignments;
let assignmentsExpireAt = 0;

export async function getArticleCategories() {
  if (cachedAssignments && Date.now() < assignmentsExpireAt) return cachedAssignments;
  if (pendingAssignments) return pendingAssignments;
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) throw new Error("Falta la variable SITE_KEY de AdminPanel");
  pendingAssignments = (async () => {
    const response = await fetch(`${ADMINPANEL_URL}/api/v1/public/${encodeURIComponent(siteKey)}/article-categories`, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar categorías de artículos`);
    const data = await response.json();
    if (!Array.isArray(data.articles) || data.articles.some((item) => typeof item?.slug !== "string" || !Array.isArray(item.categories))) throw new Error("AdminPanel: asignaciones de categorías inválidas");
    const assignments = new Map(data.articles.map((item) => [item.slug.replace(/^\/+|\/+$/g, ""), item.categories.filter(validCategory).map((category) => category.slug)]));
    cachedAssignments = assignments;
    assignmentsExpireAt = Date.now() + 60000;
    return assignments;
  })();
  try { return await pendingAssignments; } finally { pendingAssignments = undefined; }
}

export async function getCategories() {
  if (cachedCategories && Date.now() < categoriesExpireAt) return cachedCategories;
  if (pendingCategories) return pendingCategories;
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) throw new Error("Falta la variable SITE_KEY de AdminPanel");
  pendingCategories = (async () => {
    const response = await fetch(`${ADMINPANEL_URL}/api/v1/public/${encodeURIComponent(siteKey)}/categories`, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar categorías`);
    const data = await response.json();
    if (!Array.isArray(data.categories)) throw new Error("AdminPanel: respuesta de categorías inválida");
    const categories = data.categories.filter(validCategory).map(({ name, slug, description }) => ({ name: name.trim(), slug, description: typeof description === "string" ? description : "" }));
    cachedCategories = categories;
    categoriesExpireAt = Date.now() + 60000;
    return categories;
  })();
  try { return await pendingCategories; } finally { pendingCategories = undefined; }
}

let cachedRedirects;
let pendingRedirects;
let redirectsExpireAt = 0;

/** Old paths that AdminPanel redirects to a published article: Map(path -> slug). Never throws: a failure keeps the last list or returns an empty one. */
export async function getArticleRedirects() {
  if (cachedRedirects && Date.now() < redirectsExpireAt) return cachedRedirects;
  if (pendingRedirects) return pendingRedirects;
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) return cachedRedirects || new Map();
  pendingRedirects = (async () => {
    try {
      const response = await fetch(`${ADMINPANEL_URL}/api/v1/public/${encodeURIComponent(siteKey)}/article-redirects`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar redirecciones`);
      const data = await response.json();
      if (!Array.isArray(data.redirects)) throw new Error("AdminPanel: respuesta de redirecciones inválida");
      const redirects = new Map(data.redirects.filter((item) => typeof item?.path === "string" && typeof item?.slug === "string").map((item) => [item.path.normalize("NFC").replace(/^\/+|\/+$/g, ""), item.slug.replace(/^\/+|\/+$/g, "")]));
      cachedRedirects = redirects;
      redirectsExpireAt = Date.now() + 60000;
      return redirects;
    } catch (error) {
      console.error(error);
      redirectsExpireAt = Date.now() + 15000;
      cachedRedirects = cachedRedirects || new Map();
      return cachedRedirects;
    }
  })();
  try { return await pendingRedirects; } finally { pendingRedirects = undefined; }
}

export async function getPublishedArticles() {
  if (cachedArticles && Date.now() < cacheExpiresAt) return cachedArticles;
  if (pendingArticles) return pendingArticles;
  pendingArticles = loadPublishedArticles();
  try {
    const articles = await pendingArticles;
    cachedArticles = articles;
    cacheExpiresAt = Date.now() + 60000;
    return articles;
  } finally { pendingArticles = undefined; }
}

async function loadPublishedArticles() {
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) throw new Error("Falta la variable SITE_KEY de AdminPanel");

  const response = await fetch(`${ADMINPANEL_URL}/api/v1/public/${encodeURIComponent(siteKey)}/articles`, { signal: AbortSignal.timeout(60000), cache: "no-store", headers: { "Cache-Control": "no-cache" } });
  if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar artículos`);
  const data = await response.json();
  if (!Array.isArray(data.articles)) throw new Error("AdminPanel: respuesta de artículos inválida");

  return data.articles.filter((article) =>
    typeof article.title === "string" && article.title.trim() &&
    typeof article.slug === "string" && article.slug.trim() &&
    article.publishedAt && !Number.isNaN(Date.parse(article.publishedAt))
  ).map((article) => {
    const slug = article.slug.trim().replace(/^\/+|\/+$/g, "");
    return {
      id: `adminpanel:${slug}`,
      slug,
      url: `https://webdelmaestro.com/${slug}`,
      title: article.title.trim(),
      excerpt: article.excerpt || "",
      meta_title: article.seoTitle || article.metaTitle || null,
      meta_description: article.seoDescription || article.metaDescription || null,
      body: localizeMediaHtml(article.contentHtml || "", article.title),
      featured_image: localMediaUrl(panelMediaUrl(article.coverImageUrl), article.title),
      published_at: article.publishedAt,
      modified_at: null,
      created_at: null,
      category: article.category || null,
      courses: normalizeCourses(article.courses),
    };
  }).filter((article) => article.slug);
}

export async function getLegalDocument(type) {
  if (!['cookies', 'privacy', 'legal-notice'].includes(type)) throw new Error('Tipo de documento legal inválido');
  const siteKey = process.env.SITE_KEY;
  if (!siteKey) throw new Error('Falta la variable SITE_KEY de AdminPanel');
  const response = await fetch(`${ADMINPANEL_URL}/api/v1/public/${encodeURIComponent(siteKey)}/legal/${type}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`AdminPanel: error ${response.status} al consultar documento legal`);
  const document = await response.json();
  if (typeof document.title !== 'string' || typeof document.contentHtml !== 'string') throw new Error('AdminPanel: documento legal inválido');
  return { title: document.title, contentHtml: document.contentHtml };
}
