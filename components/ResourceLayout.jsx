import Link from "next/link";
import { useEffect, useState } from "react";
import { categoryPath } from "@/lib/category-utils";
import { FiGrid, FiLayers, FiBookOpen, FiSearch } from "react-icons/fi";
import styles from "./ResourceLayout.module.css";

export function ResourceNav() {
  return <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.logo}><img src="/home/libro-abierto.png" alt="" />Web del Maestro</Link><a href="https://tablasdemultiplicar.app/" className={styles.tablesLink}>Tablas de multiplicar</a></div></header>;
}
const groups = [["Etapa educativa", FiLayers, ["Infantil", "Primaria", "Familias"]], ["Materia / Área", FiBookOpen, ["Matemáticas", "Lengua", "Inglés", "Ciencias", "Arte", "Educación Física"]], ["Tipo de recurso", FiGrid, ["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"]]];
export function ResourceSidebar() {
  const [categories, setCategories] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/categories", { signal: controller.signal }).then((res) => {
      if (!res.ok) throw new Error("Error al cargar categorías");
      return res.json();
    }).then((data) => setCategories(data.categories)).catch((error) => { if (error.name !== "AbortError") setFailed(true); });
    return () => controller.abort();
  }, []);
  const byName = new Map(categories.map((category) => [category.name.toLocaleLowerCase("es"), category]));
  const grouped = new Set(groups.flatMap(([, , names]) => names.map((name) => name.toLocaleLowerCase("es"))));
  return <aside className={styles.sidebar}><h2><FiSearch /> Explora recursos</h2>{groups.map(([title, Icon, items]) => {
    return <section key={title}><h3><Icon /> {title}</h3>{items.map((name) => {
      const category = byName.get(name.toLocaleLowerCase("es"));
      return category ? <a key={name} href={categoryPath(category.slug)}>{category.name}</a> : <Link key={name} href={`/buscar?q=${encodeURIComponent(name)}`}>{name}</Link>;
    })}</section>;
  })}<section><h3><FiBookOpen /> Categorías</h3>{categories.filter((category) => !grouped.has(category.name.toLocaleLowerCase("es"))).map((category) => <a key={category.slug} href={categoryPath(category.slug)}>{category.name}</a>)}{failed && <p>No se han podido cargar las categorías.</p>}</section></aside>;
}
