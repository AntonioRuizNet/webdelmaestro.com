import Link from "next/link";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.copyright}>© {new Date().getFullYear()} Web del Maestro. Todos los derechos reservados.</div>
        <nav className={styles.legalLinks} aria-label="Información legal">
          <Link href="/politica-de-cookies">Política de cookies</Link>
          <Link href="/politica-de-privacidad">Política de privacidad</Link>
          <Link href="/aviso-legal">Aviso legal</Link>
        </nav>
      </div>
    </footer>
  );
}
