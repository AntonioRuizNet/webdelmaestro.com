import Link from "next/link";
import { useSiteConfig } from "@/components/SiteConfig";
import styles from "./ArticleBanners.module.css";

/** Dos avisos breves sobre el artículo. El de los cursos solo sale con la aplicación Cursos activa. */
export default function ArticleBanners() {
  const { courses } = useSiteConfig();
  return (
    <div className={styles.banners}>
      <a href="https://tablasdemultiplicar.app/" target="_blank" rel="noopener noreferrer" className={styles.banner}>
        <span className={styles.icon} aria-hidden="true">✖️</span>
        <span className={styles.text}><strong>Tablas de multiplicar</strong><span>Practica gratis y sube de nivel</span></span>
        <span className={styles.button}><span>Empezar </span><b aria-hidden="true">→</b></span>
      </a>
      {courses && <Link href="/cursos" className={`${styles.banner} ${styles.courses}`}>
        <span className={styles.icon} aria-hidden="true">🎓</span>
        <span className={styles.text}><strong>Cursos de IA para docentes</strong><span>Inteligencia artificial, con diploma</span></span>
        <span className={styles.button}><span>Ver cursos </span><b aria-hidden="true">→</b></span>
      </Link>}
    </div>
  );
}
