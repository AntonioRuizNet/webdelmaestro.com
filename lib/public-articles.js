import { getStaticArticleBySlug, getStaticArticlesForSitemap } from "@/data/staticArticles";
import { getPublishedArticles } from "@/lib/adminpanel";
import { formatPublishedShort } from "@/lib/publish-date";

function decodeSlug(value) {
  try { return decodeURIComponent(String(value)); } catch { return String(value); }
}

export async function getPostBySlug(slug, articles = null) {
  articles = articles || await getPublishedArticles();
  // Algunos slugs vienen de AdminPanel ya codificados (p. ej. "%e2%9c%93-tablas…") y Next los recibe decodificados.
  const wanted = decodeSlug(slug);
  return articles.find((article) => article.slug === slug || decodeSlug(article.slug) === wanted) || getStaticArticleBySlug(slug);
}

export async function getAllPostsForSitemap() {
  const articles = await getPublishedArticles();
  const slugs = new Set(articles.map((article) => article.slug));
  return [...articles, ...getStaticArticlesForSitemap().filter((post) => !slugs.has(post.slug))];
}

export async function searchPosts({ term = "", column = "title", limit = 12, random = false, exclude = [], articles = null } = {}) {
  const columns = ["title", "slug", "excerpt", "url", "search"];
  const field = columns.includes(column) ? column : "title";
  const query = String(term).toLocaleLowerCase("es");
  let posts = (articles || await getPublishedArticles()).filter((post) => {
    if (exclude.some((prefix) => post.slug.startsWith(prefix))) return false;
    const value = field === "search" ? `${post.title} ${post.excerpt || ""}` : post[field] || "";
    return String(value).toLocaleLowerCase("es").includes(query);
  });
  if (random) posts = posts.map((post) => ({ post, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ post }) => post);
  else posts.sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
  return posts.slice(0, limit);
}

export function postCards(posts) {
  return posts.map(({ id, slug, title, excerpt, featured_image, published_at }) => ({ id, slug, title, excerpt, featured_image, published_at: published_at ? new Date(published_at).toISOString() : null, published_label: formatPublishedShort(published_at) }));
}
