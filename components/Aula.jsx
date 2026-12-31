import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { FiAward, FiBookOpen, FiCheck, FiChevronDown, FiList, FiLock } from "react-icons/fi";
import { ResourceNav } from "@/components/ResourceLayout";
import { accessUrl, SITE_URL } from "@/lib/aula";
import styles from "@/styles/Aula.module.css";

export function AulaPage({ title, description = "", path, index = true, image = null, jsonLd = null, crumbs = [], signedIn = false, children }) {
  return <><Head>
    <title>{`${title} | Web del Maestro`}</title>
    {description && <meta name="description" content={description} />}
    {index ? <link rel="canonical" href={SITE_URL + path} /> : <meta name="robots" content="noindex, follow" />}
    <meta property="og:title" content={title} />{description && <meta property="og:description" content={description} />}
    <meta property="og:type" content="website" /><meta property="og:url" content={SITE_URL + path} />
    {image && <meta property="og:image" content={new URL(image, SITE_URL).href} />}
    {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
  </Head>
  <div className={styles.page}><ResourceNav />
    <div className={styles.bar}><nav aria-label="Migas de pan"><Link href="/">Inicio</Link>{crumbs.map(([name, href]) => <span key={name}> › {href ? <Link href={href}>{name}</Link> : <span aria-current="page">{name}</span>}</span>)}</nav>
      <Link href={signedIn ? "/cursos/mi-cuenta" : accessUrl(index ? path.split("?")[0] : "/cursos/mi-cuenta")}>{signedIn ? "Mi cuenta" : "Entrar"}</Link></div>
    <main className={styles.main}>{children}</main></div></>;
}

// Envía una acción a la web. Si la sesión ha caducado, lleva al acceso y luego de vuelta.
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(action, fields = {}) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/cursos/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
      const data = await response.json().catch(() => null);
      if (response.ok && data) return data;
      if (data?.expired) { await router.push(accessUrl(router.asPath.split(/[?#]/)[0])).catch(() => setError("Tu sesión ha caducado. Entra desde otra pestaña y vuelve a esta para entregar.")); return null; }
      setError(data?.error || "No se ha podido completar. Inténtalo de nuevo.");
    } catch { setError("No hay conexión con la web. Comprueba tu red e inténtalo de nuevo."); }
    finally { setBusy(false); }
    return null;
  }
  return { send, busy, error, setError };
}
// Avisa antes de abandonar la página mientras `active`: enlaces, botón atrás, recarga y cierre de la pestaña.
// En los dos últimos el navegador muestra su propio texto y no deja cambiarlo.
export function useLeaveWarning(active, message) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const here = router.asPath;
    let leaving = false;
    const ask = () => (leaving = leaving || window.confirm(message));
    const unload = (event) => { event.preventDefault(); event.returnValue = ""; };
    const change = (url) => {
      if (url.split(/[?#]/)[0] === here.split(/[?#]/)[0] || ask()) return;
      router.events.emit("routeChangeError");
      throw new Error("Navegación cancelada por el visitante"); // Next solo permite cancelar así.
    };
    router.beforePopState(({ as }) => {
      if (as === here) return false; // Vuelta tras cancelar: ya estamos en la página.
      if (ask()) return true;
      window.history.go(1);
      return false;
    });
    window.addEventListener("beforeunload", unload); router.events.on("routeChangeStart", change);
    return () => { window.removeEventListener("beforeunload", unload); router.events.off("routeChangeStart", change); router.beforePopState(() => true); };
  }, [active, message]); // eslint-disable-line react-hooks/exhaustive-deps
}
// Recorte del centro de la portada: identifica el curso en el menú y en las ilustraciones.
export const CoverMark = ({ url, className }) => (url ? <span aria-hidden="true" className={className} style={{ backgroundImage: `url("${url}")` }} /> : null);

const Item = ({ url, done, locked, current, children }) => locked
  ? <span className={styles.locked}><FiLock aria-hidden="true" /><span>{children}<span className={styles.hidden}> (bloqueada)</span></span></span>
  : <Link href={url} aria-current={current ? "page" : undefined}><span className={done ? styles.dotDone : styles.dot} aria-hidden="true">{done && <FiCheck />}</span><span>{children}{done && <span className={styles.hidden}> (hecho)</span>}</span></Link>;
// Temario a la izquierda y contenido a la derecha: ficha del curso, lecciones y pruebas. En pantallas pequeñas se abre con un botón.
// `heading` es la ficha: sustituye el título y el progreso, que ya están en su cabecera, y añade el resumen de cada módulo.
export function CourseLayout({ menu, path, failed, heading, active = path, children }) {
  const [open, setOpen] = useState(false), router = useRouter(), { final } = menu;
  return <div className={styles.course}><aside className={styles.menu} aria-label="Temario del curso">
    {heading ? <div className={styles.menuHead}><h2>Temario del curso</h2><small>{heading}</small></div>
      : <div className={styles.menuTop}><CoverMark url={menu.coverUrl} className={styles.menuCover} /><div><Link href={menu.url}>{menu.title}</Link>
      {failed ? <small>Progreso no disponible</small> : <><progress max={100} value={menu.percent} aria-label="Progreso del curso" /><small>{menu.percent} % completado</small></>}</div></div>}
    <button type="button" className={styles.menuToggle} aria-expanded={open} aria-controls="temario" onClick={() => setOpen(!open)}><FiList aria-hidden="true" /> {open ? "Ocultar temario" : "Ver temario"}</button>
    <nav id="temario" className={open ? styles.menuOpen : styles.menuList} aria-label="Temario">
      {menu.modules.map((module, m) => <details key={module.slug} id={heading ? module.slug : undefined} open={module.items.some(({ url }) => url === active) || undefined}><summary><FiBookOpen aria-hidden="true" /><span>Módulo {m + 1}: {module.title}{heading && module.summary && <small>{module.summary}</small>}</span><FiChevronDown aria-hidden="true" /></summary>
        <ol>{module.items.map((item, i) => <li key={item.url}><Item {...item} current={item.url === path}>{i + 1}. {item.title}</Item></li>)}</ol></details>)}
      {final.locked ? <span className={`${styles.menuFinal} ${styles.locked}`}><FiAward aria-hidden="true" /><span>Examen final<span className={styles.hidden}> (bloqueado)</span></span><FiLock aria-hidden="true" /></span>
        : <Link className={styles.menuFinal} href={final.url} aria-current={final.url === path ? "page" : undefined}><FiAward aria-hidden="true" /><span>Examen final{final.done && <span className={styles.done}> ✓ Superado</span>}</span></Link>}
    </nav></aside><div className={styles.content}>{router.query.bloqueada && <p role="status" className={styles.notice}>El curso se sigue en orden. Lo que buscabas se abrirá cuando completes lo que va antes. Continúa por aquí.</p>}{children}</div></div>;
}
export const Alert = ({ children }) => (children ? <p role="alert" className={styles.alert}>{children}</p> : null);
export const Progress = ({ percent, label = "Progreso del curso" }) => <div className={styles.progress}><progress max={100} value={percent} aria-label={label} /><span>{percent} %</span></div>;

// No se pide nada a YouTube hasta que el visitante decide ver el vídeo.
export function Video({ id, title }) {
  const [play, setPlay] = useState(false);
  if (!/^[\w-]{11}$/.test(id || "")) return null;
  return <div className={styles.video}>{play
    ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    : <button type="button" onClick={() => setPlay(true)}><span aria-hidden="true">▶</span><strong>Ver el vídeo</strong><small>{title}</small><small>Al reproducirlo se conecta con YouTube, que puede usar cookies.</small></button>}</div>;
}
