import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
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
      if (data?.expired) { await router.push(accessUrl(router.asPath.split(/[?#]/)[0])); return null; }
      setError(data?.error || "No se ha podido completar. Inténtalo de nuevo.");
    } catch { setError("No hay conexión con la web. Comprueba tu red e inténtalo de nuevo."); }
    finally { setBusy(false); }
    return null;
  }
  return { send, busy, error, setError };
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
