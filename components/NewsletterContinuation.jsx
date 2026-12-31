import Head from "next/head";
import { FiArrowRight, FiCheck, FiMail } from "react-icons/fi";
import { ResourceNav } from "@/components/ResourceLayout";
import styles from "@/styles/NewsletterContinuation.module.css";

export default function NewsletterContinuation() {
  return <>
    <Head>
      <title>Gracias por seguir en contacto | Web del Maestro</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="referrer" content="no-referrer" />
    </Head>
    <div className={styles.screen}>
      <ResourceNav />
      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="newsletter-title">
          <div className={styles.check} aria-hidden="true"><FiCheck /></div>
          <p className={styles.eyebrow}>Newsletter de Web del Maestro</p>
          <h1 id="newsletter-title">Gracias por seguir<br className={styles.lineBreak} /> en contacto.</h1>
          <p className={styles.intro}>Seguimos compartiendo ideas para tu aula, recursos educativos y novedades sobre inteligencia artificial para docentes.</p>
          <div className={styles.notice}><FiMail aria-hidden="true" /><p>No tienes que rellenar ningún formulario ni confirmar otro correo.</p></div>
          <p className={styles.detail}>Tu elección se registra mediante el enlace del correo que has recibido.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="/">Explorar recursos <FiArrowRight aria-hidden="true" /></a>
            <a className={styles.secondary} href="/cursos">Ver cursos de IA para docentes</a>
          </div>
          <p className={styles.unsubscribe}>Tú decides. Puedes darte de baja en cualquier momento desde el enlace de nuestros correos.</p>
        </section>
        <footer className={styles.footer}>
          <span>Web del Maestro</span>
          <nav aria-label="Información de la newsletter"><a href="/politica-de-privacidad">Privacidad</a><a href="mailto:webdelmaestro@webdelmaestro.com">Contacto</a></nav>
        </footer>
      </main>
    </div>
  </>;
}
