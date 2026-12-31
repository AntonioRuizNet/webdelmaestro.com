import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { FiArrowLeft, FiArrowRight, FiCheck, FiX } from "react-icons/fi";
import { Alert, AulaPage, CourseLayout, CoverMark, useAction, Video } from "@/components/Aula";
import { accessUrl, courseMenu, courseUrl, lessonBlocks, lessonList, lockedRedirect, menuItem, nextStep, testUrl } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Leccion key={props.path} {...props} />; }
function Leccion({ slug, title, module, lesson, menu, entry, failed, signedIn, previous, after, position, path }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const done = entry?.completed.includes(`${position.m}:${position.l}`);
  const [intro, ...blocks] = lessonBlocks(lesson.theoryHtml);
  // Al entrar en la primera lección con la sesión iniciada, el curso empieza solo.
  const starting = !entry && !failed;
  async function enroll() { if (await send("inscribir", { course: slug })) router.replace(router.asPath, undefined, { scroll: false }); }
  useEffect(() => { if (starting) enroll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function complete() { if (await send("completar", { course: slug, stage: position.m, lesson: position.l })) router.push(after.url); }
  return <AulaPage title={`${lesson.title} · ${title}`} path={path} index={false} crumbs={[["Cursos", "/cursos"], [title, courseUrl(slug)], [lesson.title]]} signedIn={signedIn}>
    <CourseLayout menu={menu} path={path} failed={failed}><article className={styles.lesson}>
      <div className={styles.intro}><div><p className={styles.meta}><span className={styles.chip}>Módulo {position.m + 1}: {module}</span> Lección {position.l + 1} de {position.count}</p><h1>{lesson.title}</h1>
        <div className={styles.theory} dangerouslySetInnerHTML={{ __html: intro.html }} /></div>
        <div className={styles.robot} aria-hidden="true"><img src="/cursos/robot.svg" alt="" width="400" height="320" /><CoverMark url={menu.coverUrl} /></div></div>
      {blocks.length > 0 && <div className={styles.blocks}>{blocks.map((block, i) => <section key={i} className={`${styles[block.kind]} ${block.half ? styles.half : ""}`}>
        <h2>{block.kind !== "plain" && <span className={styles.mark} aria-hidden="true">{block.kind === "good" ? <FiCheck /> : <FiX />}</span>}<span dangerouslySetInnerHTML={{ __html: block.title }} /></h2>
        <div className={styles.theory} dangerouslySetInnerHTML={{ __html: block.html }} /></section>)}</div>}
      {lesson.practice && <aside className={styles.practice}><img src="/cursos/lapiz.svg" alt="" width="40" height="40" /><h2>Actividad práctica</h2><p className={styles.text}>{lesson.practice}</p></aside>}
      {/* El vídeo es un recurso opcional: la lección es el texto, y de él salen las pruebas. */}
      {lesson.video && <section><h2>Vídeo de apoyo</h2><Video id={lesson.video} title={lesson.title} />
        {lesson.transcript && <details className={styles.box}><summary>Transcripción del vídeo</summary><p className={styles.text}>{lesson.transcript}</p></details>}</section>}
      {lesson.materials?.length > 0 && <section className={styles.box}><h2>Materiales para descargar</h2><ul>{lesson.materials.map((material) => <li key={material.url}><a href={material.url} rel="noopener">{material.title} (PDF)</a></li>)}</ul></section>}
      {done && <p className={styles.done}>✓ Lección completada</p>}
      <Alert>{error || (failed && "No hemos podido cargar tu progreso. Vuelve a intentarlo en unos minutos.")}</Alert>
      <nav className={styles.steps} aria-label="Lecciones">
        {previous ? <Link className={styles.secondary} href={previous.url}><FiArrowLeft aria-hidden="true" /> Lección anterior</Link> : <span />}
        {starting ? <button className={styles.primary} disabled={!error || busy} onClick={enroll}>{error && !busy ? "Reintentar" : "Preparando el curso…"}</button>
          : entry && !done ? <button className={styles.primary} disabled={busy} onClick={complete}>{busy ? "Guardando…" : <>Completar y seguir <FiArrowRight aria-hidden="true" /></>}</button>
          : <Link className={styles.primary} href={after.url}>{after.label} <FiArrowRight aria-hidden="true" /></Link>}
      </nav>
    </article></CourseLayout></AulaPage>;
}
export async function getServerSideProps(context) {
  const data = await loadCourse(context);
  if (!data) return { notFound: true };
  const { course, entry, failed, signedIn } = data, { parte, leccion } = context.params;
  const list = lessonList(course), at = list.findIndex(({ module, lesson }) => module.slug === parte && lesson.slug === leccion);
  if (at < 0) return { notFound: true };
  // Solo se entra con la sesión iniciada; al volver del acceso se comprueba el orden.
  if (!signedIn) return { redirect: { destination: accessUrl(list[at].url), permanent: false } };
  const item = list[at], menu = courseMenu(course, entry, failed);
  if (menuItem(menu, item.url).locked) return lockedRedirect(course, entry);
  // Adónde se sigue: lo que va detrás si ya está abierto (contando esta lección como leída) y, si no, lo que toca.
  const next = list[at + 1], test = { url: testUrl(course.slug, item.m, course.modules.length), label: `Prueba del módulo ${item.m + 1}` };
  const read = entry && { ...entry, completed: [...new Set([...entry.completed, item.key])] };
  const inOrder = next && (next.m === item.m || (entry && entry.stage > item.m)) ? { url: next.url, label: "Siguiente lección" } : test;
  const after = read && menuItem(courseMenu(course, read), inOrder.url).locked ? nextStep(course, read) : inOrder;
  // Solo viaja al navegador la lección pedida, no el curso entero.
  return { props: { slug: course.slug, title: course.title, module: item.module.title, lesson: item.lesson, menu, entry, failed, signedIn, previous: at ? { url: list[at - 1].url } : null, after,
    position: { m: item.m, l: item.l, count: item.module.lessons.length }, path: item.url } };
}
