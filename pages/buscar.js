import AdPlacement from "@/components/AdPlacement";
import Head from "next/head";
import Link from "next/link";
import { ResourceNav, ResourceSidebar } from "@/components/ResourceLayout";
import { FiSearch, FiLayers, FiArrowRight } from "react-icons/fi";
import { getSeasonalTerm } from "@/lib/functions";
import { postCards, searchPosts } from "@/lib/public-articles";
import { getPublishedArticles } from "@/lib/adminpanel";
import styles from "@/styles/Resources.module.css";

function ResultCard({ post }) {
  return <Link className={styles.resultCard} href={`/${post.slug}`}><div className={styles.thumbnail}>{post.featured_image ? <img src={post.featured_image} alt="" /> : <FiLayers aria-hidden="true" />}</div><div className={styles.resultInfo}><span className={styles.badge}>Recurso educativo</span><h3>{post.title}</h3>{post.excerpt && <p>{post.excerpt}</p>}<span className={styles.view}>Ver recurso <FiArrowRight /></span></div></Link>;
}
export default function BuscarPage({ q, results, trending }) {
  const term = (q || "").trim();
  const title = term ? `Resultados para “${term}” | Web del Maestro` : "Buscar en Web del Maestro";
  const description = term ? `Resultados de búsqueda para ${term} en Web del Maestro.` : "Busca fichas, actividades y recursos educativos.";
  return <><Head><title>{title}</title><meta name="description" content={description} /><link rel="canonical" href={`https://webdelmaestro.com/buscar${term ? `?q=${encodeURIComponent(term)}` : ""}`} /><meta property="og:title" content={title} /><meta property="og:description" content={description} /></Head>
    <div className={styles.page}><ResourceNav /><div className={styles.layout}><ResourceSidebar /><main className={styles.main}>
      <section className={styles.hero}><div className={styles.heroContent}><h1>Resultados de búsqueda</h1><form action="/buscar" method="get" role="search" className={styles.search}><FiSearch /><input name="q" defaultValue={q} aria-label="Buscar recursos" placeholder="Busca fichas, actividades, temas..." required /><button type="submit">Buscar</button></form><p><FiSearch /> {term ? `${results.length} ${results.length === 1 ? "resultado encontrado" : "resultados encontrados"}` : "Encuentra recursos para aprender y enseñar"}</p></div><img src="/home/hero-ninos.png" alt="" /></section>
      {term ? <><div className={styles.heading}><h2><FiLayers /> Resultados <span>{results.length}</span></h2></div>{results.length ? <><div className={styles.results}>{results.slice(0, 4).map(post => <ResultCard key={post.slug} post={post} />)}</div>{results.length >= 4 && <AdPlacement slot="5513692117" />}<div className={styles.results}>{results.slice(4).map(post => <ResultCard key={post.slug} post={post} />)}</div></> : <div className={styles.empty}><h2>No hemos encontrado resultados para “{term}”</h2><p>Prueba con otras palabras o explora las materias.</p></div>}
      {trending.length > 0 && <section className={styles.related}><h2><FiSearch /> También puede interesarte</h2><div className={styles.results}>{trending.slice(0,3).map(post => <ResultCard key={post.slug} post={post} />)}</div></section>}</> : <div className={styles.empty}><h2>¿Qué quieres encontrar?</h2><p>Escribe un tema en el buscador o explora los recursos por materia.</p><div className={styles.quickLinks}>{["Matemáticas", "Lengua", "Inglés", "Ciencias"].map(item => <Link key={item} href={`/buscar?q=${encodeURIComponent(item)}`}>{item} <FiArrowRight /></Link>)}</div></div>}
    </main></div></div></>;
}
export async function getServerSideProps({ query }) {
  const q = typeof query.q === "string" ? query.q : "";
  const term = q.trim();
  const articles = term ? await getPublishedArticles() : [];
  const [results, trending] = term ? await Promise.all([searchPosts({ articles, term, column: "search", limit: 24, random: false, exclude: ["educacion/"] }), searchPosts({ articles, term: getSeasonalTerm(), column: "title", limit: 8, random: true, exclude: ["educacion/"] })]) : [[], []];
  return { props: { q, results: postCards(results), trending: postCards(trending) } };
}

