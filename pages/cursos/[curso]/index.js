import Link from "next/link";
import { useRouter } from "next/router";
import { Alert, AulaPage, Progress, useAction, Video } from "@/components/Aula";
import { accessUrl, count, courseJsonLd, courseUrl, duration, lessonList, lessonUrl, LEVELS, nextStep, testUrl } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Curso key={props.course.slug} {...props} />; }
function Curso({ course, entry, failed, signedIn }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const lessons = lessonList(course), first = lessons[0], next = entry && nextStep(course, entry);
  async function enroll() { if (await send("inscribir", { course: course.slug })) router.push(first.url); }
  return <AulaPage title={course.seoTitle || course.title} description={course.seoDescription || course.summary} path={courseUrl(course.slug)} index={!course.old} image={course.coverUrl} jsonLd={course.old ? null : courseJsonLd(course)} crumbs={[["Cursos", "/cursos"], [course.title]]} signedIn={signedIn}>
    <section className={`${styles.hero} ${course.coverUrl ? styles.heroCover : ""}`}><div>{course.free === true && <span className={styles.free}>Gratuito</span>}<h1>{course.title}</h1><p>{course.summary}</p>
      <p className={styles.meta}>{[LEVELS[course.level] && `Nivel ${LEVELS[course.level].toLowerCase()}`, duration(course.minutes), count(course.modules.length, "módulo", "módulos"), count(lessons.length, "lección", "lecciones")].filter(Boolean).join(" · ")}</p>
      {entry && <Progress percent={entry.percent} />}
      <div className={styles.actions}>
        {next ? <Link className={styles.primary} href={next.url}>{next.label}</Link>
          : signedIn && !failed ? <button className={styles.primary} disabled={busy} onClick={enroll}>{busy ? "Un momento…" : "Empezar el curso"}</button>
          : !failed && <Link className={styles.primary} href={accessUrl(courseUrl(course.slug), "registro")}>Crear cuenta y empezar</Link>}
        {!entry && <Link className={styles.secondary} href={first.url}>Leer la primera lección</Link>}
      </div>
      {!signedIn && <p className={styles.meta}>¿Ya tienes cuenta? <Link href={accessUrl(courseUrl(course.slug))}>Entra</Link>.{course.free === true && " Puedes leer todas las lecciones sin registrarte."}</p>}
      <Alert>{error || (failed && "No hemos podido cargar tu progreso. Las lecciones siguen disponibles; vuelve a intentarlo en unos minutos.")}</Alert></div>
      {course.coverUrl && <img src={course.coverUrl} alt={course.coverAlt || ""} />}</section>
    {course.old && <p className={styles.notice}>Sigues la edición con la que empezaste. Tu progreso, tus pruebas y tu diploma se conservan.</p>}
    {course.introVideo && <Video id={course.introVideo} title={`Presentación de ${course.title}`} />}
    {course.description && <section className={styles.box}><h2>Sobre el curso</h2><p className={styles.text}>{course.description}</p></section>}
    {course.goals?.length > 0 && <section className={styles.box}><h2>Qué aprenderás</h2><ul>{course.goals.map((goal) => <li key={goal}>{goal}</li>)}</ul></section>}
    {(course.audience || course.requirements) && <section className={styles.box}>{course.audience && <><h2>A quién va dirigido</h2><p className={styles.text}>{course.audience}</p></>}{course.requirements && <><h2>Requisitos previos</h2><p className={styles.text}>{course.requirements}</p></>}</section>}
    <section className={styles.box}><h2>Temario</h2><ol className={styles.modules}>{course.modules.map((module, m) => <li key={module.id} id={module.slug}><h3>{m + 1}. {module.title}</h3>
      <ul>{module.lessons.map((lesson, l) => { const done = entry?.completed.includes(`${m}:${l}`); return <li key={lesson.id}><Link href={lessonUrl(course.slug, module.slug, lesson.slug)}>{lesson.title}</Link>{done && <span className={styles.done}>✓ Completada</span>}</li>; })}
        <li><Link href={testUrl(course.slug, m, course.modules.length)}>Prueba del módulo {m + 1}</Link>{entry && entry.stage > m && <span className={styles.done}>✓ Superada</span>}</li></ul></li>)}
      <li><h3>Examen final</h3><ul><li><Link href={testUrl(course.slug, course.modules.length, course.modules.length)}>Examen de 30 preguntas</Link>{entry?.passed && <span className={styles.done}>✓ Superado</span>}</li></ul></li></ol></section>
    <section className={styles.box}><h2>Cómo se obtiene el diploma</h2><p>Completa todas las lecciones y supera la prueba de cada módulo (8 aciertos de 10) y el examen final (24 de 30). Tras tres intentos sin superar una prueba, hay que esperar 72 horas. Es un diploma propio de aprovechamiento de Web del Maestro, no homologado, y se puede comprobar con su código.</p></section>
  </AulaPage>;
}
export async function getServerSideProps(context) {
  const props = await loadCourse(context);
  return props ? { props } : { notFound: true };
}
