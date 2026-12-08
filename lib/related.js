// Enlazado interno de los artículos: relacionados por tema y categorías enlazables.
//
// La selección es determinista (sin azar): con el mismo catálogo, un artículo enlaza
// siempre a los mismos, para que Google vea enlaces estables.
// Puntúan las palabras del título compartidas y las categorías compartidas, y pesan más
// cuanto menos frecuentes son en el catálogo ("tangram" dice más que "fichas").

const STOPWORDS = new Set("a al ante con como cual cuales cuando de del desde donde el en entre es esta este la las le lo los mas mi mis o para pero por que se sin sobre son su sus tu un una uno unos unas y ya".split(" "));
// Fórmulas que repiten muchos títulos y no describen el tema.
const FILLER = new Set(["guia", "practica", "practico", "explicacion", "paso", "hacer", "ensenar", "familia", "familias", "nino", "ninos", "nina", "ninas"]);
const GENERIC_CATEGORY = "recursos-educativos-generales";
const STAGES = new Set(["infantil", "primaria", "familias"]);
// Palabras de etapa o curso: orientan poco sobre el tema.
const WEAK_WORDS = new Set(["primaria", "infantil", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "grado", "ano", "anos"]);

const trim = (slug) => String(slug || "").replace(/^\/+|\/+$/g, "");
const normalize = (text) => String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
// Une singular y plural de forma sencilla: "colores"/"color", "numeros"/"numero".
const stem = (word) => (word.length > 3 ? word.replace(/s$/, "").replace(/e$/, "") : word);

export function titleTokens(title) {
  const words = normalize(title).split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !STOPWORDS.has(word) && !FILLER.has(word) && !/^\d+$/.test(word) && !/^(ii|iii|iv|vi|vii|viii|ix|xi|xii)$/.test(word));
  return new Set(words.map(stem));
}

// Título sin el prefijo de archivo de etiqueta, para comparar duplicados.
const titleKey = (title) => normalize(title).replace(/^s*etiquetas*:s*/, "").replace(/[^a-z0-9()]+/g, " ").trim();
// Título sin numeración final, para no mostrar varias entregas casi iguales de la misma serie.
const seriesKey = (title) => titleKey(title).replace(/\(?\b(\d+|[ivx]+)\)?\s*$/, "").replace(/[^a-z0-9]+/g, " ").trim();

// Orden estable y repartido entre empates (para que no enlacen todos a los mismos).
function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 16777619) >>> 0;
  return value;
}

const indexes = new WeakMap();

function buildIndex(articles, assignments) {
  const cached = indexes.get(articles);
  if (cached && cached.assignments === assignments) return cached;
  const words = new Map();
  const categories = new Map();
  const entries = articles.map((article) => {
    const tokens = titleTokens(article.title);
    const assigned = assignments?.get(trim(article.slug)) || (article.category?.slug ? [article.category.slug] : []);
    tokens.forEach((token) => words.set(token, (words.get(token) || 0) + 1));
    assigned.forEach((slug) => categories.set(slug, (categories.get(slug) || 0) + 1));
    return { article, slug: trim(article.slug), tokens, categories: assigned, title: titleKey(article.title), series: seriesKey(article.title) };
  });
  const index = { assignments, entries, words, categories, total: Math.max(1, entries.length) };
  indexes.set(articles, index);
  return index;
}

export function relatedArticles(post, articles, assignments = null, limit = 6) {
  if (!post || !articles?.length) return [];
  const index = buildIndex(articles, assignments);
  const own = trim(post.slug);
  const tokens = titleTokens(post.title);
  const ownTitle = titleKey(post.title);
  const categories = assignments?.get(own) || (post.category?.slug ? [post.category.slug] : []);
  const weight = (counts, key) => Math.log(1 + index.total / (counts.get(key) || 1));
  const ranked = [];
  for (const entry of index.entries) {
    // Ni el propio artículo ni otro con el mismo título.
    if (entry.slug === own || entry.title === ownTitle) continue;
    let words = 0;
    let shared = 0;
    for (const token of tokens) if (entry.tokens.has(token)) words += weight(index.words, token) * (WEAK_WORDS.has(token) ? 0.2 : 1);
    for (const slug of categories) if (entry.categories.includes(slug)) shared += weight(index.categories, slug) * (STAGES.has(slug) ? 0.4 : 1);
    if (!words && !shared) continue;
    // Las categorías tienen tope: compartir un tema del título pesa más que sumar varias categorías.
    ranked.push({ entry, score: words * 3 + Math.min(shared, 6), order: hash(`${own}|${entry.slug}`) });
  }
  ranked.sort((a, b) => b.score - a.score || a.order - b.order || a.entry.slug.localeCompare(b.entry.slug));
  const series = new Set();
  const result = [];
  for (const { entry } of ranked) {
    if (series.has(entry.series)) continue;
    series.add(entry.series);
    result.push(entry.article);
    if (result.length === limit) break;
  }
  return result;
}

// Categorías del artículo que tienen página, con la principal en primer lugar.
// `categories` es la lista de AdminPanel; `articleSlugs` evita enlazar rutas ocupadas por un artículo.
export function articleCategoryLinks(post, categories = [], assignments = null, articleSlugs = new Set()) {
  const bySlug = new Map(categories.filter((category) => !articleSlugs.has(category.slug)).map((category) => [category.slug, category]));
  const assigned = [...new Set([post?.category?.slug, ...(assignments?.get(trim(post?.slug)) || [])])].filter((slug) => bySlug.has(slug));
  const rank = (slug) => {
    if (slug === GENERIC_CATEGORY) return 3;
    if (slug === post?.category?.slug) return 0;
    return STAGES.has(slug) ? 2 : 1;
  };
  return assigned.map((slug, position) => ({ slug, position })).sort((a, b) => rank(a.slug) - rank(b.slug) || a.position - b.position)
    .map(({ slug }) => ({ slug, name: bySlug.get(slug).name, href: `/${encodeURIComponent(slug)}/` }));
}
