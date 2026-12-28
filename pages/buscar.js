import AdPlacement from "@/components/AdPlacement";
import Head from "next/head";
import Link from "next/link";
import { CourseLinks, ResourceNav, ResourceSidebar } from "@/components/ResourceLayout";
import { FiSearch, FiLayers, FiArrowRight } from "react-icons/fi";
import RelatedResources, { ResultCard } from "@/components/RelatedResources";
import { getSeasonalTerm } from "@/lib/functions";
import { postCards, searchPosts } from "@/lib/public-articles";
import { getArticleCategories, getPublishedArticles } from "@/lib/adminpanel";
import { availableCourses, articlesOfCourse, browseUrl, selectedCourse, withoutCourse } from "@/lib/courses";
import { getActiveSurvey } from "@/lib/surveys";
import styles from "@/styles/Resources.module.css";

export default function BuscarPage({ q, results, trending, courses, course, page, pages, total, survey = null }) {
  const term = (q || "").trim();
  const title = term ? `Resultados para “${term}” | Web del Maestro` : "Buscar en Web del Maestro";
  const description = term ? `Resultados de búsqueda para ${term} en Web del Maestro.` : "Busca fichas, actividades y recursos educativos.";
  return <><Head><title>{title}</title><meta name="description" content={description} /><meta name="robots" content="noindex, follow" /><link rel="canonical" href={`https://webdelmaestro.com/buscar${term ? `?q=${encodeURIComponent(term)}` : ""}`} /><meta property="og:title" content={title} /><meta property="og:description" content={description} /></Head>
    <div className={styles.page}><ResourceNav /><div className={styles.layout}><ResourceSidebar survey={survey} /><main className={styles.main}>
      <section className={styles.hero}><div className={styles.heroContent}><h1>Resultados de búsqueda</h1><form action="/buscar" method="get" role="search" className={styles.search}><FiSearch /><input name="q" defaultValue={q} aria-label="Buscar recursos" placeholder="Busca fichas, actividades, temas..." required={course === null} />{course !== null && <input type="hidden" name="curso" value={course} />}<button type="submit">Buscar</button></form><p><FiSearch /> {(term || course !== null) ? `${total} ${total === 1 ? "resultado encontrado" : "resultados encontrados"}` : "Encuentra recursos para aprender y enseñar"}</p></div><img src="/home/hero-ninos.png" alt="" /></section>
      {courses.length > 0 && <section className={styles.heading}><CourseLinks courses={courses} course={course} q={term} /></section>}
      {(term || course !== null) ? <><div className={styles.heading}><h2><FiLayers /> Resultados <span>{total}</span></h2></div>{results.length ? <><div className={styles.results}>{results.slice(0, 4).map(post => <ResultCard key={post.slug} post={post} />)}</div>{results.length >= 4 && <AdPlacement slot="5513692117" />}<div className={styles.results}>{results.slice(4, 14).map(post => <ResultCard key={post.slug} post={post} />)}</div>{results.length > 16 && <AdPlacement slot="5513692117" />}<div className={styles.results}>{results.slice(14).map(post => <ResultCard key={post.slug} post={post} />)}</div></> : <div className={styles.empty}><h2>No hemos encontrado resultados para “{term}”</h2><p>Prueba con otras palabras o explora las materias.</p></div>}
      {pages > 1 && <nav className={styles.quickLinks} aria-label="Paginación">{page > 1 && <a href={browseUrl("/buscar", { q: term, course, page: page - 1 })}>Anterior</a>}<span>Página {page} de {pages}</span>{page < pages && <a href={browseUrl("/buscar", { q: term, course, page: page + 1 })}>Siguiente</a>}</nav>}
      <RelatedResources posts={trending} /></> : <div className={styles.empty}><h2>¿Qué quieres encontrar?</h2><p>Escribe un tema en el buscador o explora los recursos por materia.</p><div className={styles.quickLinks}>{["Matemáticas", "Lengua", "Inglés", "Ciencias"].map(item => <Link key={item} href={`/buscar?q=${encodeURIComponent(item)}`}>{item} <FiArrowRight /></Link>)}</div></div>}
    </main></div></div></>;
}
export async function getServerSideProps({ query, resolvedUrl }) {
  const q = typeof query.q === "string" ? query.q : "";
  const term = q.trim();
  const articles = await getPublishedArticles();
  const matching = await searchPosts({ articles, term, column: "search", limit: articles.length, exclude: term ? ["educacion/"] : [] });
  const assignments = await getArticleCategories().catch(() => null);
  const courses = availableCourses(matching, assignments);
  const course = selectedCourse(query.curso, courses);
  if (query.curso !== undefined && course === null) {
    return { redirect: { destination: withoutCourse("/buscar", resolvedUrl), permanent: false } };
  }
  const pageSize = 24;
  const results = course === null
    ? (term ? matching.slice(0, pageSize) : [])
    : articlesOfCourse(matching, course, assignments);
  const total = results.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = course !== null && query.page !== undefined ? Number(query.page) : 1;
  if (course !== null && query.page !== undefined &&
    (typeof query.page !== "string" || !/^[1-9]\d*$/.test(query.page) || page > pages)) {
    return { redirect: { destination: browseUrl("/buscar", { q: term, course }), permanent: false } };
  }
  const [trending, survey] = await Promise.all([
    term ? searchPosts({ articles, term: getSeasonalTerm(), column: "title", limit: 8, random: true, exclude: ["educacion/"] }) : [],
    getActiveSurvey().catch(() => null),
  ]);
  return { props: { q, course, courses, page, pages, total, results: postCards(results.slice((page - 1) * pageSize, page * pageSize)), trending: postCards(trending), survey } };
}

