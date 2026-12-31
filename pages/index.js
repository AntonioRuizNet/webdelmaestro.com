import AdPlacement from "@/components/AdPlacement";
import Head from "next/head";
import { CourseLinks, ResourceNav, ResourceSidebar } from "@/components/ResourceLayout";
import { FiSearch, FiLayers, FiHash, FiClock, FiTrendingUp, FiEdit3 } from "react-icons/fi";
import { PiGraduationCap } from "react-icons/pi";
import styles from "@/styles/Home.module.css";
import { getSeasonalTerm } from "@/lib/functions";
import { postCards, searchPosts } from "@/lib/public-articles";
import { getArticleCategories, getCategories, getPublishedArticles } from "@/lib/adminpanel";
import HomeBlocks from "@/components/HomeBlocks";
import { buildHomeBlocks, imageUrls, trimBlocks } from "@/lib/home-blocks";
import { findBrokenImages } from "@/lib/image-check";
import { formatPublishedShort } from "@/lib/publish-date";
import { browseUrl } from "@/lib/courses";
import { availableCourses } from "@/lib/courses";
import { categoryPageUrl, categoryPath } from "@/lib/category-utils";
import { getSiteConfig } from "@/lib/site-config";
import { getStaticTopicsForHome } from "@/data/staticArticles";
import { getActiveSurvey } from "@/lib/surveys";
import NewsletterContinuation from "@/components/NewsletterContinuation";

// Bloques de artículos de la portada: se descartan los artículos cuya imagen da error.
async function articleBlocks(articles, assignments, categories) {
  try {
    const blocks = buildHomeBlocks({ articles, assignments, categories, hrefs: { category: categoryPath, course: (slug, course) => categoryPageUrl(slug, [], 1, course), search: (q) => browseUrl("/buscar", { q }) } });
    const broken = await findBrokenImages(imageUrls(blocks));
    const card = ({ slug, title, featured_image, published_at, badge }) => ({ slug, title, featured_image, badge: badge || null, published_at: published_at ? new Date(published_at).toISOString() : null, label: badge ? null : formatPublishedShort(published_at) });
    return trimBlocks(blocks, broken).map((block) => ({ ...block, ...(block.items ? { items: block.items.map(card) } : {}), ...(block.tabs ? { tabs: block.tabs.map((tab) => ({ ...tab, items: tab.items.map(card) })) } : {}) }));
  } catch { return []; }
}

export async function getServerSideProps({ res, query }) {
  // La URL del botón abre un agradecimiento. Mailrelay registra el clic;
  // este parámetro no identifica al visitante ni modifica una suscripción.
  if (query?.wdm_newsletter === "continuar_v1") {
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return { props: { newsletterContinuation: true } };
  }
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=15");
  const [articles, siteConfig, categories, survey, assignments] = await Promise.all([getPublishedArticles(), getSiteConfig(), getCategories().catch(() => []), getActiveSurvey().catch(() => null), getArticleCategories().catch(() => null)]);
  const homeBlocks = await articleBlocks(articles, assignments, categories);
  // Enlaces a las páginas de categoría cuando existen (mejor para Google que las páginas de búsqueda).
  const categoryLinks = Object.fromEntries(categories.map((category) => [category.name.toLocaleLowerCase("es"), categoryPath(category.slug)]));
  const [trending, interesting] = await Promise.all([
    searchPosts({ articles, term: getSeasonalTerm(), column: "title", limit: 4, random: true, exclude: ["educacion/"] }),
    searchPosts({ articles, term: "", column: "title", limit: 16, random: true, exclude: ["educacion/"] }),
  ]);
  return { props: { siteConfig, survey, homeBlocks, categoryLinks, courses: availableCourses(articles, assignments), trending: postCards(trending), interesting: postCards(interesting), printableTopics: getStaticTopicsForHome({ limit: 9, articlesPerTopic: 3, randomTopics: true, randomArticles: true }) } };
}
const stages = [["Infantil", "Recursos lúdicos y creativos (3–6 años)", "infantil-caballito.png"], ["Primaria", "Fichas y actividades para todas las áreas (6–12 años)", "primaria-mochila.png"], ["Familias", "Recursos y consejos para aprender en casa", "familias.png"]];
const subjects = [["Matemáticas", "matematicas.png"], ["Lengua", "lengua.png"], ["Inglés", "ingles.png"], ["Ciencias", "ciencias.png"], ["Arte", "arte.png"], ["Educación Física", "educacion-fisica.png"], ["Atención", "atencion.png"], ["Valores", "valores.png"]];
const collections = [["Vuelta al cole", "Materiales esenciales para empezar el curso.", "mochila-material-escolar.png"], ["Lectoescritura", "Fichas y actividades paso a paso.", "lectoescritura.png"], ["Matemáticas básicas", "Ejercicios y fichas clave de refuerzo.", "matematicas-calculadora-regla.png"]];
const search = (term) => `/buscar?q=${encodeURIComponent(term)}`;
const asset = (name) => `/home/${name}`;

export default function Home({ newsletterContinuation = false, printableTopics, trending, interesting, siteConfig = {}, categoryLinks = {}, courses = [], survey = null, homeBlocks = [] }) {
  if (newsletterContinuation) return <NewsletterContinuation />;
  const browse = (name) => categoryLinks[name.toLocaleLowerCase("es")] || search(name);
  return <>
    <Head><title>{siteConfig.seoTitle || "Web del Maestro – Recursos educativos listos para usar"}</title><meta name="description" content={siteConfig.seoDescription || "Fichas, actividades y recursos educativos para Infantil y Primaria."} /><link rel="canonical" href="https://webdelmaestro.com/" /></Head>
    <div className={styles.home}>
      <ResourceNav />
      <div className={styles.layout}>
        <ResourceSidebar survey={survey} />
        <main className={styles.main}>
          <section className={styles.hero}><div className={styles.heroCopy}><h1>Recursos educativos<br />listos <span>para usar</span></h1><p>Fichas, actividades, ejercicios y materiales para Infantil y Primaria.</p>
            <form action="/buscar" method="get" className={styles.search}><span aria-hidden="true"><FiSearch /></span><input name="q" aria-label="Buscar recursos" placeholder="Busca fichas, actividades, temas..." required /><button>Buscar</button></form>
            <div className={styles.popular}><strong>Búsquedas populares:</strong>{["Tablas de multiplicar", "Caligrafía", "Inglés", "Problemas", "Grafomotricidad"].map(term => <a key={term} href={search(term)}>{term}</a>)}</div>
          </div><img className={styles.heroImage} src={asset("hero-ninos.png")} alt="Niños aprendiendo con libros y material escolar" /></section>
          <section id="etapas" className={styles.section}><h2><span><PiGraduationCap /></span> Explora por etapa educativa</h2><div className={styles.stages}>{stages.map(([name, description, image], i) => <a className={`${styles.stage} ${styles[`stage${name === "Familias" ? 3 : i}`]}`} href={browse(name)} key={name}><img src={asset(image)} alt="" /><div><h3>{name}</h3><p>{description}</p></div><b>→</b></a>)}</div></section>
          {courses.length > 0 && <section className={styles.section}><h2><span><PiGraduationCap /></span> Explora por curso</h2><CourseLinks courses={courses} /></section>}
          <section id="temas" className={styles.section}><div className={styles.sectionHeading}><h2><span><FiHash /></span> Temas populares</h2></div><div className={styles.subjects}>{subjects.map(([name, image]) => <a href={browse(name)} key={name}><img src={asset(image)} alt="" /><strong>{name}</strong></a>)}</div></section>
          <AdPlacement slot="7874295285" />
          <section id="colecciones" className={styles.section}><div className={styles.sectionHeading}><h2><span><FiLayers /></span> Colecciones destacadas</h2><a href="/buscar">Ver más recursos →</a></div><div className={styles.collections}>{collections.map(([name, description, image], i) => <a href={search(name)} className={`${styles.collection} ${styles[`collection${i}`]}`} key={name}><div><h3>{name}</h3><p>{description}</p><span>Ver recursos &nbsp; →</span></div><img src={asset(image)} alt="" /></a>)}</div></section>
          <AdPlacement slot="7874295285" />
        </main>
      </div>
      <div className={styles.bottom} id="publicaciones">
        <section className={styles.panel}><div className={styles.sectionHeading}><h2><span><FiTrendingUp /></span> Publicaciones destacadas</h2><a href="/buscar">Ver más</a></div><div className={styles.postList}>{trending.slice(0, 3).map((post, i) => <a href={`/${post.slug}`} key={post.slug}><b>{i + 1}</b>{post.featured_image && <img src={post.featured_image} alt="" />}<div><strong>{post.title}</strong>{post.published_label && <time className={styles.postDate} dateTime={post.published_at}>{post.published_label}</time>}<p>{post.excerpt}</p></div><span>→</span></a>)}</div></section>
        <section className={styles.panel}><div className={styles.sectionHeading}><h2><span><FiClock /></span> Descubre más recursos</h2><a href="/buscar">Ver más</a></div><div className={styles.recent}>{interesting.slice(0, 4).map(post => <a href={`/${post.slug}`} key={post.slug}>{post.featured_image ? <img src={post.featured_image} alt="" /> : <div className={styles.placeholder}><FiEdit3 /></div>}<strong>{post.title}</strong>{post.published_label && <time className={styles.postDate} dateTime={post.published_at}>{post.published_label}</time>}<small>Ver recurso →</small></a>)}</div></section>
      </div>
      <HomeBlocks blocks={homeBlocks} />
      {printableTopics.length > 0 && <section className={styles.topicLinks}><h2>Fichas para imprimir</h2><div>{printableTopics.map(topic => <a key={topic.slug} href={`/${topic.slug}`}>{topic.name} →</a>)}</div></section>}
    </div>
  </>;
}

