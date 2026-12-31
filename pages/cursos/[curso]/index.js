import Link from "next/link";
import { FiAward, FiBarChart2, FiBookOpen, FiCheck, FiCheckCircle, FiClock, FiFileText, FiInfo, FiLayers, FiMonitor, FiPlayCircle, FiSmartphone, FiTarget, FiUsers, FiZap } from "react-icons/fi";
import { Alert, AulaPage, CourseLayout, Progress, Video } from "@/components/Aula";
import { accessUrl, count, courseJsonLd, courseMenu, courseUrl, duration, lessonList, LEVELS, nextStep, paragraphs } from "@/lib/aula";
import { loadCourse } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

// Next reutiliza la página al ir de una dirección a otra del mismo tipo: la clave evita arrastrar el estado anterior.
export default function Page(props) { return <Curso key={props.course.slug} {...props} />; }
function Curso({ course, entry, failed, signedIn }) {
  const lessons = lessonList(course), first = lessons[0], next = entry && nextStep(course, entry);
  const menu = courseMenu(course, entry, failed);
  return <AulaPage title={course.seoTitle || course.title} description={course.seoDescription || course.summary} path={courseUrl(course.slug)} index={!course.old} image={course.coverUrl} jsonLd={course.old ? null : courseJsonLd(course)} crumbs={[["Cursos", "/cursos"], [course.title]]} signedIn={signedIn}>
    <section className={styles.head}>{course.coverUrl && <img src={course.coverUrl} alt={course.coverAlt || ""} />}
      <div className={styles.headText}>{course.free === true && <span className={styles.free}>Gratuito</span>}<h1>{course.title}</h1><p>{course.summary}</p>
        <div className={styles.facts}>{LEVELS[course.level] && <span><FiBarChart2 aria-hidden="true" /> Nivel {LEVELS[course.level].toLowerCase()}</span>}{duration(course.minutes) && <span><FiClock aria-hidden="true" /> {duration(course.minutes)}</span>}
          <span><FiLayers aria-hidden="true" /> {count(course.modules.length, "módulo", "módulos")}</span><span><FiBookOpen aria-hidden="true" /> {count(lessons.length, "lección", "lecciones")}</span></div></div>
      <ul className={styles.perks}>{PERKS.map(([Icon, title, text]) => <li key={title}><Icon aria-hidden="true" /><div><strong>{title}</strong>{text}</div></li>)}</ul>
      <div className={styles.headBar}>
        {entry ? <><strong>Tu progreso</strong><Progress percent={entry.percent} /></>
          : <p>{failed ? "Las lecciones siguen disponibles." : signedIn ? "El curso empieza al entrar en la primera lección. Guardaremos tu progreso." : <>Para entrar en el curso necesitas una cuenta{course.free === true && " gratuita"}. ¿Ya tienes cuenta? <Link href={accessUrl(courseUrl(course.slug))}>Entra</Link>.</>}</p>}
        <div className={styles.actions}>{next ? <Link className={styles.primary} href={next.url}><FiPlayCircle aria-hidden="true" /> {next.label}</Link>
            : signedIn ? <Link className={styles.primary} href={first.url}><FiPlayCircle aria-hidden="true" /> {failed ? "Ir a la primera lección" : "Empezar el curso"}</Link>
            : <Link className={styles.primary} href={accessUrl(first.url, "registro")}>Crear cuenta y empezar</Link>}</div>
      </div></section>
    <Alert>{failed && "No hemos podido cargar tu progreso. Vuelve a intentarlo en unos minutos."}</Alert>
    {course.old && <p className={styles.notice}>Sigues la edición con la que empezaste. Tu progreso, tus pruebas y tu diploma se conservan.</p>}
    <CourseLayout menu={menu} path={courseUrl(course.slug)} active={next?.url || first.url} heading={`${count(course.modules.length, "módulo", "módulos")} · ${count(lessons.length, "lección", "lecciones")}`}>
    {course.introVideo && <Video id={course.introVideo} title={`Presentación de ${course.title}`} />}
    <div className={styles.about}>
      {course.description && <Panel icon={FiFileText} title="Sobre el curso">{paragraphs(course.description).map(({ text, note }, i) => note ? <p key={i} className={styles.tip}><FiInfo aria-hidden="true" /><span>{text}</span></p> : <p key={i} className={styles.text}>{text}</p>)}</Panel>}
        {course.goals?.length > 0 && <Panel icon={FiCheckCircle} title="Qué aprenderás"><ul className={styles.goals}>{course.goals.map((goal) => <li key={goal}><FiCheck aria-hidden="true" />{goal}</li>)}</ul></Panel>}
        {course.audience && <Panel icon={FiUsers} title="A quién va dirigido"><p className={styles.text}>{course.audience}</p></Panel>}
        {course.requirements && <Panel icon={FiMonitor} title="Requisitos previos"><p className={styles.text}>{course.requirements}</p></Panel>}
    </div>
    <Panel icon={FiAward} title="Cómo se obtiene el diploma"><p>Completa todas las lecciones y supera la prueba de cada módulo (8 aciertos de 10) y el examen final (24 de 30). Tras tres intentos sin superar una prueba, hay que esperar 72 horas. Es un diploma propio de aprovechamiento de Web del Maestro, no homologado, y se puede comprobar con su código.</p></Panel>
    </CourseLayout>
  </AulaPage>;
}
const Panel = ({ icon: Icon, title, children }) => <section className={styles.panel}><div className={styles.panelHead}><Icon aria-hidden="true" /><h2>{title}</h2></div>{children}</section>;
const PERKS = [[FiTarget, "Aprendizaje práctico", "Con ejemplos reales"], [FiZap, "A tu ritmo", "Sin fechas ni horarios"], [FiAward, "Diploma propio", "De aprovechamiento"], [FiSmartphone, "Desde cualquier dispositivo", "Ordenador, tableta o móvil"]];
export async function getServerSideProps(context) {
  const props = await loadCourse(context);
  if (!props) return { notFound: true };
  // La ficha no lleva el texto de las lecciones: solo se entrega al abrir cada una.
  const modules = props.course.modules.map(({ slug, title, summary = "", lessons }) => ({ slug, title, summary, lessons: lessons.map((lesson) => ({ slug: lesson.slug, title: lesson.title })) }));
  return { props: { ...props, course: { ...props.course, modules } } };
}
