import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, AulaPage, Progress, useAction } from "@/components/Aula";
import { accessUrl, count, courseUrl } from "@/lib/aula";
import { coursesEnabled, panelUrl, readPersonal } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

export default function MiCuenta({ me, panel }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const [name, setName] = useState(me.name), [saved, setSaved] = useState(false);
  const refresh = () => router.replace(router.asPath, undefined, { scroll: false });
  async function rename(event) { event.preventDefault(); setSaved(false); if (await send("nombre", { name })) { setSaved(true); refresh(); } }
  async function leave() { if (await send("salir")) router.push("/cursos"); }
  return <AulaPage title="Mi cuenta · Cursos" path="/cursos/mi-cuenta" index={false} crumbs={[["Cursos", "/cursos"], ["Mi cuenta"]]} signedIn>
    <h1>Mis cursos</h1>
    {me.courses.length ? me.courses.map((course) => <section key={course.course} className={styles.box}><h2><Link href={courseUrl(course.course)}>{course.title}</Link></h2>
      <Progress percent={course.percent} label={`Progreso de ${course.title}`} /><p className={styles.meta}>{count(course.completed, "lección completada", "lecciones completadas")} de {course.lessons} · {course.passed ? "Examen final superado" : course.stage === course.modules ? "Pendiente del examen final" : `Módulo ${course.stage + 1} de ${course.modules}`}</p>
      <Diploma course={course} name={me.name} panel={panel} onIssued={refresh} /></section>)
      : <p className={styles.empty}>Todavía no has empezado ningún curso. <Link href="/cursos">Ver los cursos</Link></p>}
    <section className={styles.box}><h2>Mis datos</h2><p>{me.email}</p>
      <form className={styles.form} onSubmit={rename}><label>Nombre y apellidos<input value={name} required minLength={2} maxLength={100} autoComplete="name" onChange={(event) => { setName(event.target.value); setSaved(false); }} /><small>Aparecerá en los diplomas que obtengas a partir de ahora. No cambia los ya emitidos.</small></label>
        <Alert>{error}</Alert>{saved && <p role="status" className={styles.done}>✓ Nombre guardado</p>}
        <div className={styles.actions}><button className={styles.primary} disabled={busy || name.trim() === me.name}>Guardar nombre</button><button type="button" className={styles.secondary} disabled={busy} onClick={leave}>Cerrar sesión</button></div></form></section>
  </AulaPage>;
}
function Diploma({ course, name, panel, onIssued }) {
  const { send, busy, error } = useAction(), [accepted, accept] = useState(false);
  const { diploma } = course, left = course.lessons - course.completed;
  if (diploma && !diploma.revokedAt) return <div className={styles.passed}><strong>Tienes tu diploma</strong><div className={styles.actions}><a className={styles.primary} href={`/api/cursos/diploma/${diploma.code}`}>Descargar PDF</a><a className={styles.secondary} href={`${panel}/verificar-diploma/${diploma.code}`} target="_blank" rel="noopener">Página de comprobación</a></div></div>;
  if (diploma && !diploma.reissue) return <p className={styles.notice}>Este diploma fue revocado y no se puede volver a emitir.</p>;
  if (!course.passed) return <Link href={courseUrl(course.course)}>Continuar el curso</Link>;
  if (left > 0) return <p className={styles.notice}>Para obtener el diploma {left === 1 ? "te falta 1 lección" : `te faltan ${left} lecciones`} por marcar como completada. <Link href={courseUrl(course.course)}>Ver el temario</Link></p>;
  return <div className={styles.notice}><p>{diploma ? "Tu diploma anterior se anuló y puedes emitir uno nuevo" : "Ya puedes obtener tu diploma"} a nombre de <strong>{name}</strong>. Si no está bien escrito, corrígelo antes abajo.</p>
    <label className={styles.check}><input type="checkbox" checked={accepted} onChange={(event) => accept(event.target.checked)} /><span>Entiendo que mi nombre y mi calificación serán visibles para quien compruebe el diploma con su código.</span></label>
    <Alert>{error}</Alert><button className={styles.primary} disabled={!accepted || busy} onClick={async () => { if (await send("diploma", { course: course.course, confirmName: true })) onIssued(); }}>{busy ? "Emitiendo…" : "Obtener diploma"}</button></div>;
}
export async function getServerSideProps({ req, res }) {
  if (!await coursesEnabled()) return { notFound: true };
  const me = await readPersonal(req, res, "me");
  return me ? { props: { me, panel: panelUrl() } } : { redirect: { destination: accessUrl("/cursos/mi-cuenta"), permanent: false } };
}
