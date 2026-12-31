import Link from "next/link";
import { AulaPage } from "@/components/Aula";
import { count, courseUrl, duration, LEVELS } from "@/lib/aula";
import { coursesEnabled, getCatalog, readSession } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

export default function Cursos({ courses, hasMore, page, signedIn }) {
  return <AulaPage title={page > 1 ? `Cursos para docentes · Página ${page}` : "Cursos para docentes"} description="Cursos en línea para maestros y docentes, con lecciones breves, pruebas y diploma propio de aprovechamiento." path={page > 1 ? `/cursos?page=${page}` : "/cursos"} crumbs={[["Cursos"]]} signedIn={signedIn}>
    <section className={styles.hero}><h1>Cursos para docentes</h1><p>Los cursos gratuitos se pueden leer sin registrarse. Con una cuenta guardas tu progreso, haces las pruebas y obtienes un diploma propio de aprovechamiento, no homologado.</p></section>
    {courses.length ? <ul className={styles.grid}>{courses.map((course) => <li key={course.slug} className={styles.card}>
      {course.coverUrl && <img src={course.coverUrl} alt={course.coverAlt || ""} loading="lazy" />}
      <div>{course.free === true && <span className={styles.free}>Gratuito</span>}<h2><Link href={courseUrl(course.slug)}>{course.title}</Link></h2><p>{course.summary}</p>
        <p className={styles.meta}>{[LEVELS[course.level], duration(course.minutes), count(course.lessons, "lección", "lecciones")].filter(Boolean).join(" · ")}</p></div>
    </li>)}</ul> : <p className={styles.empty}>Todavía no hay cursos publicados. Vuelve pronto.</p>}
    {(page > 1 || hasMore) && <nav className={styles.actions} aria-label="Paginación">{page > 1 && <Link href={page === 2 ? "/cursos" : `/cursos?page=${page - 1}`}>Anterior</Link>}{hasMore && <Link href={`/cursos?page=${page + 1}`}>Siguiente</Link>}</nav>}
  </AulaPage>;
}
export async function getServerSideProps({ req, query }) {
  const page = query.page === undefined ? 1 : /^[1-9]\d{0,3}$/.test(query.page) ? Number(query.page) : 0;
  if (!page || !await coursesEnabled()) return { notFound: true };
  const catalog = await getCatalog(page);
  if (page > 1 && !catalog.courses.length) return { notFound: true };
  return { props: { ...catalog, page, signedIn: !!readSession(req) } };
}
