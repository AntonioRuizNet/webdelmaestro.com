import Link from "next/link";
import { FiGrid, FiLayers, FiBookOpen, FiSearch } from "react-icons/fi";
import styles from "./ResourceLayout.module.css";

export function ResourceNav() {
  return <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.logo}><img src="/home/libro-abierto.png" alt="" />Web del Maestro</Link><a href="https://tablasdemultiplicar.app/" className={styles.tablesLink}>Tablas de multiplicar</a></div></header>;
}
const groups = [["Etapa educativa", FiLayers, ["Infantil", "Primaria", "Familias"]], ["Materia / Área", FiBookOpen, ["Matemáticas", "Lengua", "Inglés", "Ciencias", "Arte", "Educación Física"]], ["Tipo de recurso", FiGrid, ["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"]]];
export function ResourceSidebar() {
  return <aside className={styles.sidebar}><h2><FiSearch /> Explora recursos</h2>{groups.map(([title, Icon, items]) => <section key={title}><h3><Icon /> {title}</h3>{items.map(item => <Link key={item} href={`/buscar?q=${encodeURIComponent(item)}`}>{item}</Link>)}</section>)}</aside>;
}
