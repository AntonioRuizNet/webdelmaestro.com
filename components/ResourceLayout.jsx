import Link from "next/link";
import { useSiteConfig } from "@/components/SiteConfig";
import { useEffect, useRef, useState } from "react";
import { categoryPath, categoryPageUrl } from "@/lib/category-utils";
import { FiGrid, FiLayers, FiBookOpen, FiSearch } from "react-icons/fi";
import styles from "./ResourceLayout.module.css";

export function ResourceNav() {
  const { logoUrl } = useSiteConfig();
  return <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.logo}>{logoUrl ? <img className={styles.brandImage} src={logoUrl} alt="Web del Maestro" /> : <><img src="/home/libro-abierto.png" alt="" />Web del Maestro</>}</Link><a href="https://tablasdemultiplicar.app/" className={styles.tablesLink}>Tablas de multiplicar</a></div></header>;
}
const groups = [["Etapa educativa", FiLayers, ["Infantil", "Primaria", "Familias"]], ["Materia / Área", FiBookOpen, ["Matemáticas", "Lengua", "Inglés", "Ciencias", "Arte", "Educación Física"]], ["Tipo de recurso", FiGrid, ["Fichas imprimibles", "Actividades", "Ejercicios", "Tablas y esquemas", "Recursos de aula"]]];

export function CategoryFilters({ category, categories, filters, counts }) {
  const dialog = useRef(null);
  const byName = new Map(categories.map((item) => [item.name.toLocaleLowerCase("es"), item]));
  const grouped = new Set(groups.flatMap(([, , names]) => names.map((name) => name.toLocaleLowerCase("es"))));
  const option = (item) => <label className={styles.filterOption} key={item.slug}>
    <input type="checkbox" name="filter" value={item.slug} defaultChecked={item.slug === category.slug || filters.includes(item.slug)} disabled={item.slug === category.slug} onChange={(event) => event.currentTarget.form.requestSubmit()} />
    <span>{item.name}{item.slug === category.slug && " (categoría actual)"}</span><span className={styles.filterCount}>{counts[item.slug]}</span>
  </label>;
  const content = <><h2><FiSearch /> Filtra recursos</h2>
    <p className={styles.filterHint}>Combina filtros. Cada número indica cuántos resultados habrá al activar o quitar esa opción.</p>
    <form action={categoryPath(category.slug)} method="get">
      {groups.map(([title, Icon, names], index) => <section key={title}><h3><Icon /> {title}</h3>{names.map((name) => byName.get(name.toLocaleLowerCase("es"))).filter(Boolean).map((item) => index === 0 ? <a key={item.slug} className={styles.stageLink} href={categoryPageUrl(item.slug, filters.filter((filter) => filter !== item.slug))} aria-current={category.slug === item.slug ? "page" : undefined}>{item.name}</a> : option(item))}</section>)}
      <section><h3><FiBookOpen /> Categorías</h3>{categories.filter((item) => !grouped.has(item.name.toLocaleLowerCase("es"))).map(option)}</section>
      <button className={styles.filterApply} type="submit">Aplicar filtros</button>
      {filters.length > 0 && <a className={styles.filterClear} href={categoryPath(category.slug)}>Quitar filtros</a>}
    </form>
  </>;
  return <><aside className={`${styles.sidebar} ${styles.desktopFilters}`} aria-label="Filtros de recursos">{content}</aside>
    <div className={styles.mobileFilters}><button className={styles.filterToggle} type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><FiSearch /> Filtrar recursos{filters.length > 0 && ` (${filters.length})`}</button>
      <dialog ref={dialog} className={`${styles.sidebar} ${styles.filterDialog}`} aria-label="Filtrar recursos"><button type="button" className={styles.filterClose} aria-label="Cerrar filtros" onClick={() => dialog.current?.close()}>×</button>{content}</dialog>
    </div></>;
}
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
