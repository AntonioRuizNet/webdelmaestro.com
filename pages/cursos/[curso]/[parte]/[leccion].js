import Link from "next/link";
import { useRouter } from "next/router";
import { Alert, AulaPage, useAction, Video } from "@/components/Aula";
import { accessUrl, courseUrl, lessonList, testUrl } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import { metaDescription } from "@/lib/seo";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Leccion key={props.path} {...props} />; }
function Leccion({ slug, title, old, total, module, lesson, entry, signedIn, previous, next, test, position, path, description }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const done = entry?.completed.includes(`${position.m}:${position.l}`), locked = entry && position.m > entry.stage;
  // Última lección del módulo: lo siguiente es su prueba.
  const after = next && next.m === position.m ? next : test;
  async function complete() { if (await send("completar", { course: slug, stage: position.m, lesson: position.l })) router.push(after.url); }
  return <AulaPage title={`${lesson.title} · ${title}`} description={description} path={path} index={!old} crumbs={[["Cursos", "/cursos"], [title, courseUrl(slug)], [lesson.title]]} signedIn={signedIn}>
    <article className={styles.lesson}><p className={styles.meta}>Módulo {position.m + 1}: {module} · Lección {position.number} de {total}</p><h1>{lesson.title}</h1>
      <div className={styles.theory} dangerouslySetInnerHTML={{ __html: lesson.theoryHtml }} />
      {lesson.practice && <aside className={styles.practice}><h2>Actividad práctica</h2><p className={styles.text}>{lesson.practice}</p></aside>}
      {/* El vídeo es un recurso opcional: la lección es el texto, y de él salen las pruebas. */}
      {lesson.video && <section><h2>Vídeo de apoyo</h2><Video id={lesson.video} title={lesson.title} />
        {lesson.transcript && <details className={styles.box}><summary>Transcripción del vídeo</summary><p className={styles.text}>{lesson.transcript}</p></details>}</section>}
      {lesson.materials?.length > 0 && <section className={styles.box}><h2>Materiales para descargar</h2><ul>{lesson.materials.map((material) => <li key={material.url}><a href={material.url} rel="noopener">{material.title} (PDF)</a></li>)}</ul></section>}
      <div className={styles.box}>
        {done ? <p className={styles.done}>✓ Lección completada</p>
          : entry ? locked ? <p>Podrás marcarla como completada cuando superes la <Link href={testUrl(slug, entry.stage, test.modules)}>prueba del módulo {entry.stage + 1}</Link>.</p>
            : <button className={styles.primary} disabled={busy} onClick={complete}>{busy ? "Guardando…" : "Marcar como completada y seguir"}</button>
          : <p>{signedIn ? <><Link href={courseUrl(slug)}>Empieza el curso</Link> para guardar tu progreso.</> : <><Link href={accessUrl(path, "registro")}>Crea una cuenta</Link> o <Link href={accessUrl(path)}>entra</Link> para guardar tu progreso y obtener el diploma.</>}</p>}
        <Alert>{error}</Alert>
        <nav className={styles.actions} aria-label="Lecciones">{previous && <Link className={styles.secondary} href={previous.url}>← {previous.title}</Link>}
          {next && next.m === position.m ? <Link className={styles.secondary} href={next.url}>{next.title} →</Link> : <><Link className={styles.secondary} href={test.url}>Prueba del módulo {position.m + 1} →</Link>{next && <Link className={styles.secondary} href={next.url}>Módulo {next.m + 1} →</Link>}</>}</nav>
      </div>
    </article></AulaPage>;
}
export async function getServerSideProps(context) {
  const data = await loadCourse(context);
  if (!data) return { notFound: true };
  const { course, entry, signedIn } = data, { parte, leccion } = context.params;
  const list = lessonList(course), at = list.findIndex(({ module, lesson }) => module.slug === parte && lesson.slug === leccion);
  if (at < 0) return { notFound: true };
  // Solo viaja al navegador la lección pedida, no el curso entero.
  const item = list[at], brief = (x) => (x ? { url: x.url, title: x.lesson.title, m: x.m } : null);
  return { props: { slug: course.slug, title: course.title, old: !!course.old, total: list.length, module: item.module.title, lesson: item.lesson, entry, signedIn, previous: brief(list[at - 1]), next: brief(list[at + 1]),
    test: { url: testUrl(course.slug, item.m, course.modules.length), modules: course.modules.length }, position: { m: item.m, l: item.l, number: at + 1 }, path: item.url, description: metaDescription({ body: item.lesson.theoryHtml, title: item.lesson.title }) } };
}
