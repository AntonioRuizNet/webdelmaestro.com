import Link from "next/link";
import { FiGrid, FiLayers, FiBookOpen, FiSearch } from "react-icons/fi";
import styles from "./ResourceLayout.module.css";

export function ResourceNav() {
  return <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.logo}><img src="/home/libro-abierto.png" alt="" />Web del Maestro</Link></div></header>;
}
const groups = [["Etapa educativa", FiLayers, ["Infantil", "Primaria", "Secundaria", "Familias"]], ["Materia / Área", FiBookOpen, ["Matemáticas", "Lengua", "Inglés", "Ciencias", "Arte", "Educación Física"]], ["Tipo de recurso", FiGrid, ["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"]]];
export function ResourceSidebar() {
  return <aside className={styles.sidebar}><h2><FiSearch /> Explora recursos</h2>{groups.map(([title, Icon, items]) => <section key={title}><h3><Icon /> {title}</h3>{items.map(item => <Link key={item} href={`/buscar?q=${encodeURIComponent(item)}`}>{item}</Link>)}</section>)}<Link className={styles.button} href="/buscar">Buscar recursos →</Link></aside>;
}
