import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { Alert, AulaPage, CourseLayout, useAction, useLeaveWarning } from "@/components/Aula";
import { accessUrl, courseMenu, courseUrl, lockedRedirect, menuItem, nextStep, stageOf } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

const when = (value) => new Date(value).toLocaleString("es", { dateStyle: "long", timeStyle: "short" });

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Prueba key={props.path} {...props} />; }
function Prueba({ slug, title, menu, stage, final, entry, failed, signedIn, path, next }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [retryAt, setRetryAt] = useState(null);
  const name = final ? "Examen final" : `Prueba del módulo ${stage + 1}`, size = final ? 30 : 10, needed = final ? 24 : 8;
  useEffect(() => { setRetryAt(entry && !result && entry.stage === stage ? entry.retryAt : null); }, [entry, stage, result]);
  useLeaveWarning(!!test && !result, "Si sales ahora, perderás este intento y todas las respuestas. ¿Quieres salir?");
  // El último intento de esta prueba quedó sin entregar.
  const lost = entry?.history?.filter((attempt) => attempt.stage === stage).sort((a, b) => b.number - a.number)[0]?.hits === null;
  async function start() {
    const data = await send("empezar", { course: slug, stage });
    if (!data) return;
    if (data.retryAt) return setRetryAt(data.retryAt);
    setAnswers(data.questions.map(() => null)); setResult(null); setTest(data); window.scrollTo(0, 0);
  }
  function choose(i, j) { const copy = [...answers]; copy[i] = j; setAnswers(copy); }
  async function submit(event) {
    event.preventDefault();
    const data = await send("entregar", { course: slug, attemptId: test.attemptId, answers });
    if (!data) return;
    setResult(data); window.scrollTo(0, 0); router.replace(path, undefined, { scroll: false });
  }
  const missing = answers.filter((a) => a === null).length;
  return <AulaPage title={`${name} · ${title}`} path={path} index={false} crumbs={[["Cursos", "/cursos"], [title, courseUrl(slug)], [name]]} signedIn={signedIn}>
    <CourseLayout menu={menu} path={path} failed={failed}><h1>{name}</h1>
    {test ? <form className={styles.test} onSubmit={submit}>
      {result && <div role="status" className={result.passed ? styles.passed : styles.notice}><h2>{result.passed ? "¡Superada!" : "Todavía no"} · {result.hits} de {size}</h2>
        <p>{result.passed ? (final ? "Has superado el examen final." : "Ya puedes seguir con el módulo siguiente.") : `Necesitas ${needed} aciertos. Repasa las explicaciones y vuelve a intentarlo.`}</p>
        <div className={styles.actions}>{result.passed ? next && <Link className={styles.primary} href={next.url}>{next.label}</Link> : <button type="button" className={styles.primary} disabled={busy} onClick={start}>Hacer otro intento</button>}<Link className={styles.secondary} href={courseUrl(slug)}>Volver al curso</Link></div>
        {!result.passed && retryAt && <p>Podrás volver a intentarlo a partir del {when(retryAt)}.</p>}</div>}
      {!result && <p className={styles.notice}><strong>No salgas de esta página hasta entregar.</strong> Si sales sin terminar, perderás el intento y todas las respuestas.</p>}
      {test.questions.map((question, i) => <fieldset key={i} disabled={!!result || busy} className={styles.box}><legend>{i + 1}. {question.prompt}</legend>
        {question.options.map((option, j) => <label key={j}><input type="radio" name={`p${i}`} checked={answers[i] === j} onChange={() => choose(i, j)} /> {option}</label>)}
        {result && <p className={result.feedback[i].ok ? styles.done : styles.wrong}><strong>{result.feedback[i].ok ? "✓ Correcta." : "✗ Incorrecta."}</strong> {result.feedback[i].explanation}</p>}</fieldset>)}
      {!result && <div className={styles.actions}><button className={styles.primary} disabled={busy || missing > 0}>{busy ? "Corrigiendo…" : "Entregar"}</button>{missing > 0 && <span role="status">{missing === 1 ? "Falta 1 respuesta." : `Faltan ${missing} respuestas.`}</span>}</div>}
      <Alert>{error}</Alert>
    </form> : <section className={styles.box}>
      <p>{size} preguntas con una sola respuesta correcta. Se supera con {needed} aciertos.</p>
      {entry && !entry.passed && entry.stage === stage && !retryAt && <p className={styles.notice}>{lost && <>Saliste del último intento sin entregarlo y se ha perdido. </>}<strong>Antes de empezar:</strong> si sales sin terminar, perderás el intento y todas las respuestas. Tienes 3 intentos: si los agotas sin aprobar, {final ? "el examen" : "la prueba"} se bloqueará durante 3 días para que puedas volver a repasar el temario.</p>}
      {failed ? <Alert>No hemos podido cargar tu progreso. Vuelve a intentarlo en unos minutos.</Alert>
        : entry.stage > stage || entry.passed ? <><p className={styles.done}>✓ Ya has superado esta prueba.</p>{next && <Link className={styles.primary} href={next.url}>{next.label}</Link>}</>
        : retryAt ? <p role="status">Has agotado los 3 intentos. Podrás volver a intentarlo a partir del {when(retryAt)}. Aprovecha estos días para repasar el temario.</p>
        : <button className={styles.primary} disabled={busy} onClick={start}>{busy ? "Preparando…" : `Empezar · intento ${((entry.next - 1) % 3) + 1} de 3`}</button>}
      <Alert>{error}</Alert></section>}</CourseLayout>
  </AulaPage>;
}
export async function getServerSideProps(context) {
  const data = await loadCourse(context);
  if (!data) return { notFound: true };
  const { course, entry, failed, signedIn } = data, { parte } = context.params, modules = course.modules.length;
  const stage = stageOf(parte, modules);
  // La dirección de un módulo no tiene página propia: su temario está en la ficha.
  if (stage === null) return course.modules.some(({ slug }) => slug === parte) ? { redirect: { destination: `${courseUrl(course.slug)}#${parte}`, permanent: false } } : { notFound: true };
  const path = `${courseUrl(course.slug)}/${parte}`, menu = courseMenu(course, entry, failed);
  if (!signedIn) return { redirect: { destination: accessUrl(path), permanent: false } };
  if (menuItem(menu, path).locked) return lockedRedirect(course, entry);
  return { props: { slug: course.slug, title: course.title, menu, stage, final: stage === modules, entry, failed, signedIn, path, next: entry && nextStep(course, entry) } };
}
