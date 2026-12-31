import { Fragment } from "react";
import AdPlacement from "@/components/AdPlacement";
import RelatedResources from "@/components/RelatedResources";
import SharePost from "@/components/SharePost";
// pages/[...slug].js
import Head from "next/head";
import { ResourceNav } from "@/components/ResourceLayout";
import { FiHome, FiTrendingUp, FiCalendar } from "react-icons/fi";
import styles from "@/styles/Resources.module.css";
import CardList from "@/components/CardList";
import StaticArticleRenderer from "@/components/StaticArticles/StaticArticleRenderer";
import StaticTopicPage from "@/components/StaticArticles/StaticTopicPage";
import { getSeasonalTerm } from "@/lib/functions";
import ArticleBanners from "@/components/ArticleBanners";
import ArticlePdfDownloads from "@/components/ArticlePdfDownloads";
import CategoryPage from "@/components/CategoryPage";
import SidebarSurvey from "@/components/SidebarSurvey";
import ReportError from "@/components/ReportError";
import { formatPublished } from "@/lib/publish-date";
import { absoluteUrl, articleJsonLd, headingWithTitle, metaDescription } from "@/lib/seo";

// Bloque de anuncio de los artículos (texto, final y columna lateral).
// Bloques de AdSense de los artículos: cada ubicación tiene el suyo para medir su rendimiento por separado.
const IN_TEXT_AD_SLOT = "7125017718"; // WDM-Articulo-Texto (In-article)
const END_AD_SLOT = "9008945024"; // WDM-Articulo-Final (display)
const SIDEBAR_AD_SLOT = "5730132770"; // En-Articulo-1 (display)

function serializeDate(value) {
  return value instanceof Date ? value.toISOString() : value || null;
}

export default function BlogPostPage({ post, staticTopic, canonicalUrl, trending, related = [], categoryLinks = [], category, listing, categories, filters, counts, courses, course, survey = null }) {
  if (category) return <CategoryPage category={category} listing={listing} categories={categories} filters={filters} counts={counts} courses={courses} course={course} survey={survey} />;
  const pageTitle = staticTopic?.title || post?.title || "Web del Maestro";
  const pageDescription =
    staticTopic?.description ||
    post?.seo_description ||
    "Recursos y manualidades para niños en Web del Maestro";

  if (!post && !staticTopic) {
    return (
      <div>
        <ResourceNav />
        <div className="container">
          <h1>Post no encontrado</h1>
        </div>
      </div>
    );
  }

  const title = post?.meta_title || pageTitle;
  const description = pageDescription;

  return (
    <>
      <Head>
        <title>{post?.meta_title ? title : `${title} | Web del Maestro`}</title>
        <meta name="description" content={description} />
        {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
        <meta property="og:type" content={staticTopic ? "website" : "article"} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        {post?.featured_image && <meta property="og:image" content={absoluteUrl(post.featured_image)} />}
        {post?.featured_image && <meta property="og:image:alt" content={post.title} />}
        {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
        {post?.published_at && <meta property="article:published_time" content={post.published_at} />}
        <meta property="og:site_name" content="Web del Maestro" />
        <meta property="og:locale" content="es_ES" />
        {post?.json_ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: post.json_ld }} />}
        {/* adsbygoogle.js lo carga AdPlacement cuando la página ya está lista: si va aquí, los anuncios
            automáticos modifican la página antes de que React se enganche y la vuelve a dibujar entera */}
        <meta name="google-adsense-account" content="ca-pub-0494029669278178" />
      </Head>

      <ResourceNav />

      <div className={styles.postLayout}>
        <article className={styles.article}>
          <div className={styles.breadcrumbs}><a href="/"><FiHome /> Inicio</a><span>›</span>{categoryLinks[0] && <><a href={categoryLinks[0].href}>{categoryLinks[0].name}</a><span>›</span></>}<span>{pageTitle}</span></div>
          <ArticleBanners />
          {staticTopic ? (
            <StaticTopicPage topic={staticTopic} />
          ) : post.source === "static" ? (
            <StaticArticleRenderer post={post} />
          ) : (
            <>
              {!/<h1(?:\s|>)/i.test(post.body || "") && <h1>{post.title}</h1>}
              {post.published_label && <p className={styles.published}><FiCalendar aria-hidden="true" /> Publicado el <time dateTime={post.published_at}>{post.published_label}</time></p>}
              {/* Imagen destacada visible solo si el cuerpo no trae ninguna (artículos informativos sin ilustración central) */}
              {post.featured_image && !/<img\s/i.test(post.body || "") && <img className={styles.featuredImage} src={post.featured_image} alt={post.title} width={1200} height={675} loading="eager" decoding="async" />}
              {/* Texto del artículo con anuncios intercalados (ver lib/ad-layout.js) */}
              <div className="post-content">{(post.bodyChunks || [post.body || ""]).map((chunk, index) => <Fragment key={`${post.slug}-${index}`}>
                {index > 0 && <AdPlacement slot={IN_TEXT_AD_SLOT} layout="in-article" />}
                <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: chunk }} />
              </Fragment>)}</div>
              <ArticlePdfDownloads pdfs={post.pdfDownloads} />
            </>
          )}
          {/* Anuncio al terminar el contenido, separado de los botones de compartir */}
          {(post || staticTopic) && <AdPlacement key={`fin-${post?.slug || staticTopic?.slug}`} slot={END_AD_SLOT} />}
          {/* Enlaces a las categorías (y al tema de fichas) del artículo */}
          {categoryLinks.length > 0 && <nav className={styles.topics} aria-label="Temas de este artículo"><span>Temas:</span>{categoryLinks.map((link) => <a key={link.href} href={link.href}>{link.name}</a>)}</nav>}
          {post && <><ReportError slug={post.slug} title={post.title} /><SharePost title={pageTitle} url={canonicalUrl} /><RelatedResources posts={related} currentSlug={post.slug} limit={6} /></>}
        </article>

        <div className={styles.postSide}>
        {survey && <SidebarSurvey survey={survey} />}
        <div className={styles.postAside}>
          <h2><FiTrendingUp /> En tendencia</h2>
          <AdPlacement key={`lateral-${post?.slug || staticTopic?.slug}`} slot={SIDEBAR_AD_SLOT} />
          <CardList posts={trending} gridColumns={1} />
        </div>
        </div>
      </div>
    </>
  );
}

export async function getServerSideProps({ params, query, req, res, resolvedUrl }) {
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=15");
  const slugParam = params?.slug;
  if (!slugParam) return { notFound: true };

  const fullSlug = Array.isArray(slugParam) ? slugParam.join("/") : slugParam;
  const [, search = ""] = (resolvedUrl || `/${fullSlug}`).split(/\?(.*)/s, 2);
  const hasTrailingSlash = req.headers["x-wdm-trailing-slash"] === "1";
  const suffix = search ? `?${search}` : "";

  // Imports solo en servidor
  const { getPostBySlug, postCards, searchPosts } = await import("@/lib/public-articles");
  const { getPublishedArticles } = await import("@/lib/adminpanel");
  const articles = await getPublishedArticles();

  const post = await getPostBySlug(fullSlug, articles);
  let staticTopic = null;

  if (!post) {
    const staticArticles = await import("@/data/staticArticles");
    staticTopic = staticArticles.getStaticTopicBySlug(fullSlug);
  }

  if (!post && !staticTopic) {
    if (!fullSlug.includes("/")) {
      const { getCategories, getArticleCategories } = await import("@/lib/adminpanel");
      const { paginateCategory, categoryArticles, categoryFilterCounts, filterGroupResolver, STAGE_SLUGS, categoryPath } = await import("@/lib/category-utils");
      const categories = await getCategories();
      const category = categories.find((item) => item.slug === fullSlug);
      if (category) {
        if (!hasTrailingSlash) return { redirect: { destination: `/${fullSlug}/${suffix}`, permanent: true } };
        const assignments = await getArticleCategories();
        const requested = query.filter === undefined ? [] : Array.isArray(query.filter) ? query.filter : [query.filter];
        const known = new Set(categories.map((item) => item.slug));
        const filters = [...new Set(requested.filter((item) => typeof item === "string" && known.has(item) && item !== category.slug && !STAGE_SLUGS.includes(item)))].sort();
        const groupOf = filterGroupResolver(categories);
        const { availableCourses, articlesOfCourse, coursesApplyTo, selectedCourse, withoutCourse } = await import("@/lib/courses");
        // Los cursos son solo de Primaria: Infantil y Familias no los muestran y un ?curso= se quita de la URL.
        const courses = coursesApplyTo(category.slug) ? availableCourses(categoryArticles(articles, category.slug, assignments, filters, groupOf), assignments) : [];
        const course = selectedCourse(query.curso, courses);
        if (query.curso !== undefined && course === null) {
          return { redirect: { destination: withoutCourse(categoryPath(category.slug), resolvedUrl), permanent: false } };
        }
        const matchingCourse = course === null ? articles : articlesOfCourse(articles, course, assignments);
        const listing = paginateCategory(matchingCourse, category.slug, query.page, 12, assignments, filters, groupOf);
        if (!listing) return { notFound: true };
        const counts = categoryFilterCounts(articles, category.slug, filters, categories, assignments, groupOf);
        const { getActiveSurvey } = await import("@/lib/surveys");
        const survey = await getActiveSurvey().catch(() => null);
        return { props: { category, categories, filters, counts, courses, course, survey, listing: { ...listing, articles: postCards(listing.articles) } } };
      }
    }
    // Old URLs: first the ones declared in AdminPanel (recovered with the Taller editorial), then
    // the exact equivalents (AMP, /educacion, image pages of an article), if the article exists.
    const { legacyRedirect, panelRedirect, sheetTopicRedirect, taxonomyRedirect, truncatedRedirect } = await import("@/lib/legacy-redirect");
    const { getArticleRedirects } = await import("@/lib/adminpanel");
    const { getStaticArticleBySlug, getStaticTopicBySlug } = await import("@/data/staticArticles");
    const clean = (slug) => { try { return decodeURIComponent(String(slug)); } catch { return String(slug); } };
    const bySlug = new Map(articles.map((article) => [clean(article.slug).replace(/^\/+|\/+$/g, ""), article.slug]));
    const declared = panelRedirect(fullSlug, await getArticleRedirects(), (slug) => bySlug.get(slug) || null);
    if (declared) return { redirect: { destination: declared, permanent: true } };
    const repaired = sheetTopicRedirect(fullSlug, (topic) => Boolean(getStaticTopicBySlug(topic))) || truncatedRedirect(fullSlug, (slug) => bySlug.get(slug) || null);
    if (repaired) return { redirect: { destination: repaired, permanent: true } };
    const legacy = legacyRedirect(fullSlug, (slug) => bySlug.get(slug) || getStaticArticleBySlug(slug)?.slug || null);
    if (legacy) return { redirect: { destination: legacy, permanent: true } };
    // Old category and tag archives, only when no article matched.
    const archive = taxonomyRedirect(fullSlug);
    if (archive) return { redirect: { destination: archive, permanent: true } };
    if (hasTrailingSlash) return { redirect: { destination: `/${fullSlug}${suffix}`, permanent: true } };
    return { notFound: true };
  }
  if (hasTrailingSlash) return { redirect: { destination: `/${fullSlug}${suffix}`, permanent: true } };

  let safePost = null;

  if (post) {
    const { cleanPostWidgets } = await import("@/lib/cleanPostWidgets");
    let cleanedBody = post.source === "static" ? post.body || "" : cleanPostWidgets(post.body || "");
    let pdfDownloads = [];
    if (post.source !== "static") {
      const { splitTrailingPdfLinks } = await import("@/lib/pdf/article-pdf-links.cjs");
      const result = splitTrailingPdfLinks(cleanedBody);
      cleanedBody = headingWithTitle(result.html, post.title);
      pdfDownloads = result.pdfs;
    }

    const { splitForAds } = await import("@/lib/ad-layout");
    safePost = {
      ...post,
      body: cleanedBody,
      bodyChunks: post.source === "static" ? null : splitForAds(cleanedBody),
      pdfDownloads,
      published_label: formatPublished(post.published_at),
      created_at: serializeDate(post.created_at),
      published_at: serializeDate(post.published_at),
      modified_at: serializeDate(post.modified_at),
    };
  }

  // Se usa el slug tal como lo guarda AdminPanel para que coincida con el sitemap.
  const canonicalUrl = `https://webdelmaestro.com/${String(post?.slug || fullSlug).replace(/^\/+/, "")}`;

  // Enlazado interno: categorías del artículo y relacionados del mismo tema. Si AdminPanel
  // no responde a las categorías, el artículo se muestra igual.
  let related = [];
  let categoryLinks = [];
  if (safePost) {
    const { getCategories, getArticleCategories } = await import("@/lib/adminpanel");
    const { relatedArticles, articleCategoryLinks } = await import("@/lib/related");
    const [allCategories, assignments] = await Promise.all([getCategories().catch(() => []), getArticleCategories().catch(() => null)]);
    categoryLinks = articleCategoryLinks(safePost, allCategories, assignments, new Set(articles.map((article) => article.slug)));
    related = relatedArticles(safePost, articles, assignments, 6);

    safePost.seo_description = metaDescription(safePost);
    safePost.json_ld = articleJsonLd(safePost, canonicalUrl, safePost.seo_description, categoryLinks[0]);

    const sheet = /^fichas\/([^/]+)\//.exec(safePost.slug);
    if (sheet) {
      const { getStaticTopicBySlug } = await import("@/data/staticArticles");
      const topic = getStaticTopicBySlug(`fichas/${sheet[1]}`);
      if (topic) categoryLinks = [...categoryLinks, { name: topic.name, href: `/fichas/${sheet[1]}` }];
    }
  }

  const trending = await searchPosts({
    term: getSeasonalTerm(),
    articles,
    column: "title",
    limit: 6,
    random: true,
    exclude: ["educacion/"],
  });

  const { getActiveSurvey } = await import("@/lib/surveys");
  const survey = await getActiveSurvey().catch(() => null);

  return {
    props: {
      survey,
      post: safePost,
      staticTopic,
      canonicalUrl,
      trending: postCards(trending),
      related: postCards(related),
      categoryLinks: categoryLinks.map(({ name, href }) => ({ name, href })),
    },
  };
}

