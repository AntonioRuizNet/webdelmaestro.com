import Link from "next/link";
import { useRouter } from "next/router";
import { FiAward, FiBarChart2, FiBookOpen, FiCheck, FiCheckCircle, FiChevronDown, FiClock, FiFileText, FiInfo, FiLayers, FiList, FiMonitor, FiPlay, FiPlayCircle, FiSmartphone, FiTarget, FiUsers, FiZap } from "react-icons/fi";
import { Alert, AulaPage, Progress, useAction, Video } from "@/components/Aula";
import { accessUrl, count, courseJsonLd, courseMenu, courseUrl, duration, lessonList, LEVELS, nextStep, paragraphs } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Curso key={props.course.slug} {...props} />; }
function Curso({ course, entry, failed, signedIn }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const lessons = lessonList(course), first = lessons[0], next = entry && nextStep(course, entry);
  async function enroll() { if (await send("inscribir", { course: course.slug })) router.push(first.url); }
  const menu = courseMenu(course, entry), active = next?.url || first.url;
  return <AulaPage title={course.seoTitle || course.title} description={course.seoDescription || course.summary} path={courseUrl(course.slug)} index={!course.old} image={course.coverUrl} jsonLd={course.old ? null : courseJsonLd(course)} crumbs={[["Cursos", "/cursos"], [course.title]]} signedIn={signedIn}>
    <section className={styles.head}>{course.coverUrl && <img src={course.coverUrl} alt={course.coverAlt || ""} />}
      <div className={styles.headText}>{course.free === true && <span className={styles.free}>Gratuito</span>}<h1>{course.title}</h1><p>{course.summary}</p>
        <div className={styles.facts}>{LEVELS[course.level] && <span><FiBarChart2 aria-hidden="true" /> Nivel {LEVELS[course.level].toLowerCase()}</span>}{duration(course.minutes) && <span><FiClock aria-hidden="true" /> {duration(course.minutes)}</span>}
          <span><FiLayers aria-hidden="true" /> {count(course.modules.length, "módulo", "módulos")}</span><span><FiBookOpen aria-hidden="true" /> {count(lessons.length, "lección", "lecciones")}</span></div></div>
      <div className={styles.headBar}>
        {entry ? <><strong>Tu progreso</strong><Progress percent={entry.percent} /></>
          : <p>{failed ? "Las lecciones siguen disponibles." : signedIn ? "Empieza el curso para guardar tu progreso y obtener el diploma." : <>{course.free === true && "Puedes leer todas las lecciones sin registrarte. "}¿Ya tienes cuenta? <Link href={accessUrl(courseUrl(course.slug))}>Entra</Link>.</>}</p>}
        <div className={styles.actions}>{!entry && <Link className={styles.secondary} href={first.url}>Leer la primera lección</Link>}
          {next ? <Link className={styles.primary} href={next.url}><FiPlayCircle aria-hidden="true" /> {next.label}</Link>
            : signedIn && !failed ? <button className={styles.primary} disabled={busy} onClick={enroll}>{busy ? "Un momento…" : "Empezar el curso"}</button>
            : !failed && <Link className={styles.primary} href={accessUrl(courseUrl(course.slug), "registro")}>Crear cuenta y empezar</Link>}</div>
      </div></section>
    <Alert>{error || (failed && "No hemos podido cargar tu progreso. Vuelve a intentarlo en unos minutos.")}</Alert>
    {course.old && <p className={styles.notice}>Sigues la edición con la que empezaste. Tu progreso, tus pruebas y tu diploma se conservan.</p>}
    <ul className={styles.perks}>{PERKS.map(([Icon, title, text]) => <li key={title}><Icon aria-hidden="true" /><div><strong>{title}</strong>{text}</div></li>)}</ul>
    {course.introVideo && <Video id={course.introVideo} title={`Presentación de ${course.title}`} />}
    <div className={styles.about}>
      {course.description && <Panel icon={FiFileText} title="Sobre el curso" className={styles.aboutMain}>{paragraphs(course.description).map(({ text, note }, i) => note ? <p key={i} className={styles.tip}><FiInfo aria-hidden="true" /><span>{text}</span></p> : <p key={i} className={styles.text}>{text}</p>)}</Panel>}
      <div className={styles.aboutSide}>
        {course.goals?.length > 0 && <Panel icon={FiCheckCircle} title="Qué aprenderás" className={styles.wide}><ul className={styles.goals}>{course.goals.map((goal) => <li key={goal}><FiCheck aria-hidden="true" />{goal}</li>)}</ul></Panel>}
        {course.audience && <Panel icon={FiUsers} title="A quién va dirigido"><p className={styles.text}>{course.audience}</p></Panel>}
        {course.requirements && <Panel icon={FiMonitor} title="Requisitos previos"><p className={styles.text}>{course.requirements}</p></Panel>}
      </div></div>
    <Panel icon={FiList} title="Temario del curso" extra={`${count(course.modules.length, "módulo", "módulos")} · ${count(lessons.length, "lección", "lecciones")}`}>
      <div className={styles.syllabus}>{menu.modules.map((module, m) => <details key={module.slug} id={module.slug} open={module.items.some(({ url }) => url === active) || undefined}>
        <summary><b aria-hidden="true">{m + 1}</b><div><h3>{module.title}</h3>{module.summary && <p>{module.summary}</p>}</div><FiChevronDown aria-hidden="true" /></summary>
        <ul>{module.items.map((item) => { const here = item.url === active && !item.done; return <li key={item.url}><Link href={item.url} className={here ? styles.now : undefined}>
          <span className={item.done ? styles.dotDone : here ? styles.play : styles.dot} aria-hidden="true">{item.done ? <FiCheck /> : here && <FiPlay />}</span><span>{item.title}</span>{item.done && <em><FiCheck aria-hidden="true" /> {/\/prueba-\d+$/.test(item.url) ? "Superada" : "Completada"}</em>}</Link></li>; })}</ul></details>)}
        <Link className={styles.final} href={menu.final.url}><b aria-hidden="true"><FiAward /></b><div><h3>Examen final</h3><p>30 preguntas sobre todo el curso.</p></div>{menu.final.done && <em><FiCheck aria-hidden="true" /> Superado</em>}</Link></div></Panel>
    <Panel icon={FiAward} title="Cómo se obtiene el diploma"><p>Completa todas las lecciones y supera la prueba de cada módulo (8 aciertos de 10) y el examen final (24 de 30). Tras tres intentos sin superar una prueba, hay que esperar 72 horas. Es un diploma propio de aprovechamiento de Web del Maestro, no homologado, y se puede comprobar con su código.</p></Panel>
  </AulaPage>;
}
const Panel = ({ icon: Icon, title, extra, className = "", children }) => <section className={`${styles.panel} ${className}`}><div className={styles.panelHead}><Icon aria-hidden="true" /><h2>{title}</h2>{extra && <span>{extra}</span>}</div>{children}</section>;
const PERKS = [[FiTarget, "Aprendizaje práctico", "Con ejemplos reales"], [FiZap, "A tu ritmo", "Sin fechas ni horarios"], [FiAward, "Diploma propio", "De aprovechamiento"], [FiSmartphone, "Desde cualquier dispositivo", "Ordenador, tableta o móvil"]];
export async function getServerSideProps(context) {
  const props = await loadCourse(context);
  return props ? { props } : { notFound: true };
}
