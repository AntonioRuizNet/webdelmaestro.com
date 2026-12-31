import Link from "next/link";
import { useRouter } from "next/router";
import { FiArrowLeft, FiArrowRight, FiCheck, FiX } from "react-icons/fi";
import { Alert, AulaPage, CourseLayout, CoverMark, useAction, Video } from "@/components/Aula";
import { accessUrl, courseMenu, courseUrl, lessonBlocks, lessonList, testUrl } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import { metaDescription } from "@/lib/seo";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Leccion key={props.path} {...props} />; }
function Leccion({ slug, title, old, total, module, lesson, menu, entry, failed, signedIn, previous, next, test, position, path, description }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const done = entry?.completed.includes(`${position.m}:${position.l}`), locked = entry && position.m > entry.stage;
  const [intro, ...blocks] = lessonBlocks(lesson.theoryHtml);
  // Quien sigue el curso pasa por la prueba al acabar cada módulo; quien solo lee continúa con la lección siguiente.
  const after = next && (next.m === position.m || !entry || entry.stage > position.m) ? next : test;
  const name = after === next ? "Siguiente lección" : `Prueba del módulo ${position.m + 1}`;
  async function complete() { if (await send("completar", { course: slug, stage: position.m, lesson: position.l })) router.push(after.url); }
  return <AulaPage title={`${lesson.title} · ${title}`} description={description} path={path} index={!old} crumbs={[["Cursos", "/cursos"], [title, courseUrl(slug)], [lesson.title]]} signedIn={signedIn}>
    <CourseLayout menu={menu} path={path} failed={failed}><article className={styles.lesson}>
      <div className={styles.intro}><div><p className={styles.meta}><span className={styles.chip}>Módulo {position.m + 1}: {module}</span> Lección {position.number} de {total}</p><h1>{lesson.title}</h1>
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
      {done ? <p className={styles.done}>✓ Lección completada</p>
        : locked ? <p>Podrás marcarla como completada cuando superes la <Link href={testUrl(slug, entry.stage, test.modules)}>prueba del módulo {entry.stage + 1}</Link>.</p>
        : !entry && !failed && <p>{signedIn ? <><Link href={courseUrl(slug)}>Empieza el curso</Link> para guardar tu progreso.</> : <><Link href={accessUrl(path, "registro")}>Crea una cuenta</Link> o <Link href={accessUrl(path)}>entra</Link> para guardar tu progreso y obtener el diploma.</>}</p>}
      <Alert>{error || (failed && "No hemos podido cargar tu progreso. Vuelve a intentarlo en unos minutos.")}</Alert>
      <nav className={styles.steps} aria-label="Lecciones">
        {previous ? <Link className={styles.secondary} href={previous.url}><FiArrowLeft aria-hidden="true" /> Lección anterior</Link> : <span />}
        <div><span>{position.number} de {total}</span>{total <= 12 && <span className={styles.dots} aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i + 1 === position.number ? styles.here : undefined} />)}</span>}</div>
        {entry && !done && !locked ? <button className={styles.primary} disabled={busy} onClick={complete}>{busy ? "Guardando…" : <>Completar y seguir <FiArrowRight aria-hidden="true" /></>}</button>
          : <Link className={styles.primary} href={after.url}>{name} <FiArrowRight aria-hidden="true" /></Link>}
      </nav>
    </article></CourseLayout></AulaPage>;
}
export async function getServerSideProps(context) {
  const data = await loadCourse(context);
  if (!data) return { notFound: true };
  const { course, entry, failed, signedIn } = data, { parte, leccion } = context.params;
  const list = lessonList(course), at = list.findIndex(({ module, lesson }) => module.slug === parte && lesson.slug === leccion);
  if (at < 0) return { notFound: true };
  // Solo viaja al navegador la lección pedida, no el curso entero.
  const item = list[at], brief = (x) => (x ? { url: x.url, title: x.lesson.title, m: x.m } : null);
  return { props: { slug: course.slug, title: course.title, old: !!course.old, total: list.length, module: item.module.title, lesson: item.lesson, menu: courseMenu(course, entry), entry, failed, signedIn, previous: brief(list[at - 1]), next: brief(list[at + 1]),
    test: { url: testUrl(course.slug, item.m, course.modules.length), modules: course.modules.length }, position: { m: item.m, l: item.l, number: at + 1 }, path: item.url, description: metaDescription({ body: item.lesson.theoryHtml, title: item.lesson.title }) } };
}
