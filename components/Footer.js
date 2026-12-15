import Link from "next/link";
import styles from "./Footer.module.css";
import { openPrivacySettings } from "@/lib/consent-bridge";
import FormDialog from "@/components/FormDialog";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.copyright}>© {new Date().getFullYear()} Web del Maestro. Todos los derechos reservados.</div>
        <nav className={styles.legalLinks} aria-label="Información legal">
          <FormDialog form="contacto" buttonLabel="Contacto" buttonClassName={styles.linkButton} title="Contacto" intro="Escríbenos y te responderemos lo antes posible." />
          <Link href="/politica-de-cookies">Política de cookies</Link>
          <Link href="/politica-de-privacidad">Política de privacidad</Link>
          <Link href="/aviso-legal">Aviso legal</Link>
          <a href="/politica-de-cookies" onClick={(event) => { if (openPrivacySettings()) event.preventDefault(); }}>Configurar privacidad</a>
        </nav>
      </div>
    </footer>
  );
}
