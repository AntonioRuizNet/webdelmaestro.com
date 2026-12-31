import Link from "next/link";
import { useSiteConfig } from "@/components/SiteConfig";
import { useEffect, useRef, useState } from "react";
import { categoryPath, categoryPageUrl, FILTER_GROUPS, STAGE_SLUGS } from "@/lib/category-utils";
import { FiGrid, FiLayers, FiBookOpen, FiSearch } from "react-icons/fi";
import { browseUrl } from "@/lib/courses";
import SidebarSurvey from "@/components/SidebarSurvey";
import styles from "./ResourceLayout.module.css";

export function ResourceNav() {
  const { logoUrl, courses } = useSiteConfig();
  return <header className={styles.header}><div className={styles.headerInner}><Link href="/" className={styles.logo}>{logoUrl ? <img className={styles.brandImage} src={logoUrl} alt="Web del Maestro" /> : <><img src="/home/libro-abierto.png" alt="" />Web del Maestro</>}</Link>{courses && <Link href="/cursos" className={styles.coursesLink}>Cursos</Link>}<a href="https://tablasdemultiplicar.app/" className={styles.tablesLink}>Tablas de multiplicar</a></div></header>;
}
export function CourseLinks({ courses, course = null, path = "/buscar", q, filters }) {
  if (!courses.length) return null;
  return <nav className={styles.courseLinks} aria-label="Curso">
    <div>{courses.map((item) => <a key={item} href={browseUrl(path, { q, filters, course: item })} aria-current={item === course ? "page" : undefined}><b>{item}.º</b> de Primaria</a>)}</div>
    {course !== null && <a className={styles.allCourses} href={browseUrl(path, { q, filters })}>← Todos los cursos</a>}
  </nav>;
}

const icons = { etapa: FiLayers, materia: FiBookOpen, tipo: FiGrid };
const groups = FILTER_GROUPS.map(([key, title, names]) => [title, icons[key], names]);

// Sobre el menú lateral: el banner de los cursos (solo con la aplicación Cursos activa) y la encuesta en marcha.
function SideStack({ survey, children }) {
  const { courses } = useSiteConfig();
  if (!courses && !survey) return children;
  return <div className={styles.sideStack}>
    {courses && <Link href="/cursos" className={styles.coursesBanner}><span aria-hidden="true">🎓</span><span><strong>Cursos online de IA</strong>para docentes</span><b aria-hidden="true">→</b></Link>}
    {survey && <SidebarSurvey survey={survey} />}{children}</div>;
}

export function CategoryFilters({ category, categories, filters, counts, course = null, survey = null }) {
  const byName = new Map(categories.map((item) => [item.name.toLocaleLowerCase("es"), item]));
  const grouped = new Set(groups.flatMap(([, , names]) => names.map((name) => name.toLocaleLowerCase("es"))));
  const option = (item) => <label className={styles.filterOption} key={item.slug}>
    <input type="checkbox" name="filter" value={item.slug} defaultChecked={item.slug === category.slug || filters.includes(item.slug)} disabled={item.slug === category.slug} onChange={(event) => event.currentTarget.form.requestSubmit()} />
    <span>{item.name}{item.slug === category.slug && " (categoría actual)"}</span><span className={styles.filterCount}>{counts[item.slug]}</span>
  </label>;
  // Oculta las opciones sin recursos con la etapa y los filtros actuales. Los recuentos se calculan en cada
  // visita, así que la opción vuelve a aparecer en cuanto haya un artículo. Las marcadas se muestran siempre.
  const visible = (item) => item.slug === category.slug || filters.includes(item.slug) || counts[item.slug] > 0;
  const optionSection = (key, title, Icon, items) => {
    const shown = items.filter(visible);
    return shown.length > 0 && <section key={key}><h3><Icon /> {title}</h3>{shown.map(option)}</section>;
  };
  // Al cambiar de etapa se conservan los filtros; si la página actual no es una etapa, pasa a ser un filtro más.
  const carried = STAGE_SLUGS.includes(category.slug) ? filters : [...new Set([category.slug, ...filters])].sort();
  const stageUrl = (slug) => categoryPageUrl(slug, carried.filter((filter) => filter !== slug));
  const content = <><h2><FiSearch /> Filtra recursos</h2>
    <p className={styles.filterHint}>Elige primero la etapa. Las opciones de un mismo grupo se suman y los grupos se combinan entre sí. Cada número indica los recursos de esa opción con el resto de filtros; las opciones sin recursos no se muestran.</p>
    <form action={categoryPath(category.slug)} method="get">
      {course !== null && <input type="hidden" name="curso" value={course} />}
      {groups.map(([title, Icon, names], index) => {
        const items = names.map((name) => byName.get(name.toLocaleLowerCase("es"))).filter(Boolean);
        return index === 0
          ? <section key={title}><h3><Icon /> {title}</h3>{items.map((item) => <a key={item.slug} className={styles.stageLink} href={stageUrl(item.slug)} aria-current={category.slug === item.slug ? "page" : undefined}>{item.name}</a>)}</section>
          : optionSection(title, title, Icon, items);
      })}
      {optionSection("categorias", "Categorías", FiBookOpen, categories.filter((item) => !grouped.has(item.name.toLocaleLowerCase("es"))))}
      <button className={styles.filterApply} type="submit">Aplicar filtros</button>
      {(filters.length > 0 || course !== null) && <a className={styles.filterClear} href={categoryPath(category.slug)}>Quitar filtros</a>}
    </form>
  </>;
  const panel = <ResponsiveFilters label="Filtros de recursos" toggleLabel={`Filtrar recursos${filters.length > 0 ? ` (${filters.length})` : ""}`}>{content}</ResponsiveFilters>;
  return <SideStack survey={survey}>{panel}</SideStack>;
}

// En escritorio muestra el panel lateral; en móvil y tablet, un botón que abre el panel en un diálogo.
function ResponsiveFilters({ label, toggleLabel, children }) {
  const dialog = useRef(null);
  return <><aside className={`${styles.sidebar} ${styles.desktopFilters}`} aria-label={label}>{children}</aside>
    <div className={styles.mobileFilters}><button className={styles.filterToggle} type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><FiSearch /> {toggleLabel}</button>
      <dialog ref={dialog} className={`${styles.sidebar} ${styles.filterDialog}`} aria-label={label}><button type="button" className={styles.filterClose} aria-label="Cerrar filtros" onClick={() => dialog.current?.close()}>×</button>{children}</dialog>
    </div></>;
}
export function ResourceSidebar({ survey = null }) {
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
  const filters = <ResponsiveFilters label="Explora recursos" toggleLabel="Explorar recursos"><h2><FiSearch /> Explora recursos</h2>{groups.map(([title, Icon, items]) => {
    return <section key={title}><h3><Icon /> {title}</h3>{items.map((name) => {
      const category = byName.get(name.toLocaleLowerCase("es"));
      return category ? <a key={name} href={categoryPath(category.slug)}>{category.name}</a> : <Link key={name} href={`/buscar?q=${encodeURIComponent(name)}`}>{name}</Link>;
    })}</section>;
  })}<section><h3><FiBookOpen /> Categorías</h3>{categories.filter((category) => !grouped.has(category.name.toLocaleLowerCase("es"))).map((category) => <a key={category.slug} href={categoryPath(category.slug)}>{category.name}</a>)}{failed && <p>No se han podido cargar las categorías.</p>}</section></ResponsiveFilters>;
  return <SideStack survey={survey}>{filters}</SideStack>;
}
