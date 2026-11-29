import Head from "next/head";
import styles from "@/styles/Home.module.css";
import { getSeasonalTerm } from "@/lib/functions";
import { postCards, searchPosts } from "@/lib/public-articles";
import { getPublishedArticles } from "@/lib/adminpanel";
import { getStaticTopicsForHome } from "@/data/staticArticles";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=15");
  const articles = await getPublishedArticles();
  const [trending, interesting] = await Promise.all([
    searchPosts({ articles, term: getSeasonalTerm(), column: "title", limit: 4, random: true, exclude: ["educacion/"] }),
    searchPosts({ articles, term: "", column: "title", limit: 16, random: true, exclude: ["educacion/"] }),
  ]);
  return { props: { trending: postCards(trending), interesting: postCards(interesting), printableTopics: getStaticTopicsForHome({ limit: 9, articlesPerTopic: 3, randomTopics: true, randomArticles: true }) } };
}
const stages = [["Infantil", "Recursos lúdicos y creativos (3–6 años)", "infantil-caballito.png"], ["Primaria", "Fichas y actividades para todas las áreas (6–12 años)", "primaria-mochila.png"], ["Secundaria", "Materiales y ejercicios (12–16 años)", "secundaria-matraz.png"], ["Familias", "Recursos y consejos para aprender en casa", "familias.png"]];
const subjects = [["Matemáticas", "matematicas.png"], ["Lengua", "lengua.png"], ["Inglés", "ingles.png"], ["Ciencias", "ciencias.png"], ["Arte", "arte.png"], ["Educación Física", "educacion-fisica.png"], ["Atención", "atencion.png"], ["Valores", "valores.png"], ["Otros", "otros.png"]];
const collections = [["Vuelta al cole", "Materiales esenciales para empezar el curso.", "mochila-material-escolar.png"], ["Lectoescritura", "Fichas y actividades paso a paso.", "lectoescritura.png"], ["Matemáticas básicas", "Ejercicios y fichas clave de refuerzo.", "matematicas-calculadora-regla.png"]];
const search = (term) => `/buscar?q=${encodeURIComponent(term)}`;
const asset = (name) => `/home/${name}`;

export default function Home({ printableTopics, trending, interesting }) {
  return <>
    <Head><title>Web del Maestro – Recursos educativos listos para usar</title><meta name="description" content="Fichas, actividades y recursos educativos para Infantil, Primaria y Secundaria." /><link rel="canonical" href="https://webdelmaestro.com/" /></Head>
    <div className={styles.home}>
      <header className={styles.header}>
        <a href="/" className={styles.logo}><img src={asset("libro-abierto.png")} alt="" />Web del Maestro</a>
        <nav className={styles.navigation} aria-label="Navegación principal"><a className={styles.active} href="/">⌂ Inicio</a><a href="#etapas">▦ Recursos</a><a href="#colecciones">▱ Colecciones</a><a href="#temas">♧ Temas</a><a href="#publicaciones">▤ Publicaciones</a></nav>
        <a className={styles.login} href="/login">♙ Iniciar sesión</a>
      </header>
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Explorar recursos"><h2>⚲ &nbsp; Explora recursos</h2>
          <div className={styles.sideGroup}><h3>♧ &nbsp; Etapa educativa</h3>{stages.map(([name]) => <a key={name} href={search(name)}>{name}</a>)}</div>
          <div className={styles.sideGroup}><h3>▣ &nbsp; Materia / Área</h3>{subjects.slice(0, 6).map(([name]) => <a key={name} href={search(name)}>{name}</a>)}<a className={styles.more} href="#temas">Ver todas las materias →</a></div>
          <div className={styles.sideGroup}><h3>▱ &nbsp; Tipo de recurso</h3>{["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"].map(name => <a key={name} href={search(name)}>{name}</a>)}</div>
          <a className={styles.sideButton} href="/buscar">Buscar recursos →</a>
        </aside>
        <main className={styles.main}>
          <section className={styles.hero}><div className={styles.heroCopy}><h1>Recursos educativos<br />listos <span>para usar</span></h1><p>Fichas, actividades, ejercicios y materiales para Infantil, Primaria y Secundaria.</p>
            <form action="/buscar" method="get" className={styles.search}><span aria-hidden="true">⌕</span><input name="q" aria-label="Buscar recursos" placeholder="Busca fichas, actividades, temas..." required /><button>Buscar</button></form>
            <div className={styles.popular}><strong>Búsquedas populares:</strong>{["Tablas de multiplicar", "Caligrafía", "Inglés", "Problemas", "Grafomotricidad"].map(term => <a key={term} href={search(term)}>{term}</a>)}</div>
          </div><img className={styles.heroImage} src={asset("hero-ninos.png")} alt="Niños aprendiendo con libros y material escolar" /></section>
          <section id="etapas" className={styles.section}><h2><span>♧</span> Explora por etapa educativa</h2><div className={styles.stages}>{stages.map(([name, description, image], i) => <a className={`${styles.stage} ${styles[`stage${i}`]}`} href={search(name)} key={name}><img src={asset(image)} alt="" /><div><h3>{name}</h3><p>{description}</p></div><b>→</b></a>)}</div></section>
          <section id="temas" className={styles.section}><div className={styles.sectionHeading}><h2><span>#</span> Temas populares</h2><a href="/buscar">Ver todos los temas →</a></div><div className={styles.subjects}>{subjects.map(([name, image]) => <a href={search(name)} key={name}><img src={asset(image)} alt="" /><strong>{name}</strong></a>)}</div></section>
          <section id="colecciones" className={styles.section}><div className={styles.sectionHeading}><h2><span>▱</span> Colecciones destacadas</h2><a href="/buscar">Ver más recursos →</a></div><div className={styles.collections}>{collections.map(([name, description, image], i) => <a href={search(name)} className={`${styles.collection} ${styles[`collection${i}`]}`} key={name}><div><h3>{name}</h3><p>{description}</p><span>Ver recursos &nbsp; →</span></div><img src={asset(image)} alt="" /></a>)}</div></section>
        </main>
      </div>
      <div className={styles.bottom} id="publicaciones">
        <section className={styles.panel}><div className={styles.sectionHeading}><h2>🔥 Publicaciones destacadas</h2><a href="/buscar">Ver más →</a></div><div className={styles.postList}>{trending.slice(0, 3).map((post, i) => <a href={`/${post.slug}`} key={post.slug}><b>{i + 1}</b>{post.featured_image && <img src={post.featured_image} alt="" />}<div><strong>{post.title}</strong><p>{post.excerpt}</p></div><span>→</span></a>)}</div></section>
        <section className={styles.panel}><div className={styles.sectionHeading}><h2><span>◷</span> Descubre más recursos</h2><a href="/buscar">Ver todos →</a></div><div className={styles.recent}>{interesting.slice(0, 4).map(post => <a href={`/${post.slug}`} key={post.slug}>{post.featured_image ? <img src={post.featured_image} alt="" /> : <div className={styles.placeholder}>✎</div>}<strong>{post.title}</strong><small>Ver recurso →</small></a>)}</div></section>
      </div>
      {printableTopics.length > 0 && <section className={styles.topicLinks}><h2>Fichas para imprimir</h2><div>{printableTopics.map(topic => <a key={topic.slug} href={`/${topic.slug}`}>{topic.name} →</a>)}</div></section>}
    </div>
  </>;
}

