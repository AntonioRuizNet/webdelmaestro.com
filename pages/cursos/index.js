import Link from "next/link";
import { useState } from "react";
import { FiArrowRight, FiBarChart2, FiBookOpen, FiCalendar, FiCheck, FiClock } from "react-icons/fi";
import { AulaPage, Progress } from "@/components/Aula";
import { count, courseUrl, duration, LEVELS } from "@/lib/aula";
import { coursesEnabled, getCatalog, readPersonal, readSession } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

export default function Cursos({ courses, hasMore, page, signedIn, mine }) {
  const [topic, setTopic] = useState("");
  // Los filtros actúan sobre los cursos a la vista: con varias páginas esconderían resultados de las demás.
  const topics = page > 1 || hasMore ? [] : [...new Set(courses.flatMap((course) => course.topics || []))];
  const shown = topic ? courses.filter((course) => course.topics?.includes(topic)) : courses;
  // "Gratuita" solo mientras lo sean todos los cursos.
  const free = courses.length > 0 && courses.every((course) => course.free === true);
  return <AulaPage title={page > 1 ? `Cursos para docentes · Página ${page}` : "Cursos para docentes"} description="Cursos en línea para maestros y docentes, con lecciones breves, pruebas y diploma propio de aprovechamiento." path={page > 1 ? `/cursos?page=${page}` : "/cursos"} crumbs={[["Cursos"]]} signedIn={signedIn}>
    <section className={styles.banner}><div><h1>Cursos para <span>docentes</span></h1><p>Formación {free ? "gratuita, práctica" : "práctica"} y a tu ritmo. Aprende, realiza las pruebas y obtén un diploma propio de aprovechamiento.</p>
      <p className={styles.monthly}><FiCalendar aria-hidden="true" /><span><strong>Cada mes publicamos nuevos cursos.</strong> ¡Vuelve pronto!</span></p></div>
      <img src="/cursos/cabecera.svg" alt="" width="760" height="300" /></section>
    <div className={styles.listHead}><h2>Cursos disponibles</h2>
      {topics.length > 0 && <div className={styles.filters} role="group" aria-label="Filtrar por tema">{["", ...topics].map((name) => <button key={name} type="button" aria-pressed={topic === name} onClick={() => setTopic(name)}>{name || "Todos"}</button>)}</div>}</div>
    {courses.length ? <ul className={styles.catalog}>{shown.map((course) => <li key={course.slug}>
      <div className={styles.cover}>{course.coverUrl ? <img src={course.coverUrl} alt={course.coverAlt || ""} /> : <FiBookOpen aria-hidden="true" />}{mine[course.slug]?.finished && <span className={styles.finished}><FiCheck aria-hidden="true" /> Terminado</span>}{mine[course.slug] && !mine[course.slug].finished && <span className={styles.started}>En curso</span>}</div>
      <div className={styles.info}>{course.free === true && <span className={styles.free}>Gratuito</span>}<h3><Link href={courseUrl(course.slug)}>{course.title}</Link></h3><p>{course.summary}</p>{mine[course.slug] && !mine[course.slug].finished && <div className={styles.cardProgress}><Progress percent={mine[course.slug].percent} label={`Progreso de ${course.title}`} /></div>}
        <div className={styles.facts}><span><FiBookOpen aria-hidden="true" /> {count(course.lessons, "lección", "lecciones")}</span>
          {duration(course.minutes) && <span><FiClock aria-hidden="true" /> {duration(course.minutes)}</span>}
          {LEVELS[course.level] && <span><FiBarChart2 aria-hidden="true" /> Nivel {LEVELS[course.level].toLowerCase()}</span>}
          <span className={styles.go} aria-hidden="true"><FiArrowRight /></span></div></div>
    </li>)}</ul> : <p className={styles.empty}>Todavía no hay cursos publicados. Vuelve pronto.</p>}
    {(page > 1 || hasMore) && <nav className={styles.actions} aria-label="Paginación">{page > 1 && <Link href={page === 2 ? "/cursos" : `/cursos?page=${page - 1}`}>Anterior</Link>}{hasMore && <Link href={`/cursos?page=${page + 1}`}>Siguiente</Link>}</nav>}
  </AulaPage>;
}
export async function getServerSideProps({ req, res, query }) {
  const page = query.page === undefined ? 1 : /^[1-9]\d{0,3}$/.test(query.page) ? Number(query.page) : 0;
  if (!page || !await coursesEnabled()) return { notFound: true };
  const catalog = await getCatalog(page);
  if (page > 1 && !catalog.courses.length) return { notFound: true };
  // Si falla la consulta del progreso, el catálogo se muestra igual, sin marcas.
  const me = await readPersonal(req, res, "me").catch((error) => { console.error(`[cursos] ${error.message}`); return null; });
  const mine = Object.fromEntries((me?.courses || []).map(({ course, percent, passed, completed, lessons }) => [course, { percent, finished: passed && completed >= lessons }]));
  return { props: { ...catalog, page, signedIn: !!readSession(req), mine } };
}
