// pages/sitemap.xml.js
import { getAllPostsForSitemap } from "@/lib/public-articles";
import { getArticleCategories, getCategories } from "@/lib/adminpanel";
import { getCatalog, coursesEnabled } from "@/lib/aula-server";
import { courseUrl } from "@/lib/aula";
import { categoryPath } from "@/lib/category-utils";

const BASE_URL = "https://webdelmaestro.com";

const xml = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Catálogo y fichas de Cursos, solo si está activado. Un fallo no debe dejar la web sin mapa.
async function getCoursePages() {
  try {
    if (!await coursesEnabled()) return [];
    const list = [];
    for (let page = 1, more = true; more && page <= 20; page += 1) {
      const { courses, hasMore } = await getCatalog(page);
      list.push(...courses);
      more = hasMore;
    }
    return list.length ? [{ path: "/cursos" }, ...list.map(({ slug, updatedAt }) => ({ path: courseUrl(slug), updatedAt }))] : [];
  } catch (error) { console.error(`[cursos] mapa del sitio: ${error.message}`); return []; }
}

function generateSiteMap(posts, categories = [], coursePages = []) {
  const urls = posts
    .map((post) => {
      const slug = String(post.slug || "").replace(/^\/+/, ""); // quitamos / inicial si lo hubiera

      const lastDate = post.modified_at || post.published_at || new Date().toISOString();

      const lastmod = new Date(lastDate).toISOString();

      return `
  <url>
    <loc>${xml(`${BASE_URL}/${slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    })
    .join("");

  // Páginas de categoría sin filtros (las URLs con filtros declaran como canónica la de la categoría).
  const categoryUrls = categories.map((category) => `
  <url>
    <loc>${xml(`${BASE_URL}${categoryPath(category.slug)}`)}</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`).join("");

  const courseUrls = coursePages.map(({ path, updatedAt }) => `
  <url>
    <loc>${xml(`${BASE_URL}${path}`)}</loc>${updatedAt ? `
    <lastmod>${new Date(updatedAt).toISOString()}</lastmod>` : ""}
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`).join("");

  // Home incluida también en el sitemap
  const nowIso = new Date().toISOString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${BASE_URL}/</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  ${categoryUrls}
  ${courseUrls}
  ${urls}
</urlset>`;
}

export async function getServerSideProps({ res }) {
  const [posts, allCategories, assignments, coursePages] = await Promise.all([getAllPostsForSitemap(), getCategories().catch(() => []), getArticleCategories().catch(() => new Map()), getCoursePages()]);
  const used = new Set([...assignments.values()].flat());
  const categories = allCategories.filter((category) => used.has(category.slug));

  const sitemap = generateSiteMap(posts, categories, coursePages);

  res.setHeader("Content-Type", "text/xml");
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
}

// No renderiza nada en React, solo sirve el XML
export default function SiteMap() {
  return null;
}
