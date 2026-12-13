import Head from "next/head";
import { ResourceNav, CategoryFilters, CourseLinks } from "@/components/ResourceLayout";
import CardList from "@/components/CardList";
import AdPlacement from "@/components/AdPlacement";
import { categoryPageUrl, categoryPath } from "@/lib/category-utils";
import styles from "@/styles/Resources.module.css";

export default function CategoryPage({ category, listing, categories, filters, counts, courses = [], course = null, survey = null }) {
  const pageUrl = `https://webdelmaestro.com${categoryPageUrl(category.slug, [], listing.page)}`;
  return <><Head><title>{category.name} | Web del Maestro</title><meta name="description" content={category.description || `Recursos educativos de ${category.name}.`} /><link rel="canonical" href={pageUrl} /></Head>
    <div className={styles.page}><ResourceNav /><div className={styles.layout}><CategoryFilters category={category} categories={categories} filters={filters} counts={counts} course={course} survey={survey} /><main className={styles.main}>
      <section className={`${styles.empty} ${styles.categoryHeader}`}>
        <div><h1>{category.name}</h1>{category.description && <p>{category.description}</p>}<p>{listing.total} recursos</p><CourseLinks courses={courses} course={course} path={categoryPath(category.slug)} filters={filters} /></div>
        <aside className={styles.todayBox} aria-label="Novedades de hoy">
          <strong>{listing.today > 0 ? `${listing.today} ${listing.today === 1 ? "recurso nuevo" : "recursos nuevos"} hoy` : "Hoy aún no hay recursos nuevos"}</strong>
          <span>¡Vuelve mañana para ver los nuevos recursos!</span>
        </aside>
      </section>
      {listing.total ? <section className={styles.related} aria-label="Artículos de la categoría"><CardList posts={listing.articles.slice(0, 6)} gridColumns={3} />{listing.articles.length > 6 && <><AdPlacement slot="5513692117" /><CardList posts={listing.articles.slice(6)} gridColumns={3} /></>}</section> :<p>No hay recursos que coincidan con estos filtros. Prueba a quitar alguno.</p>}
      {listing.pages > 1 && <nav className={styles.quickLinks} aria-label="Paginación">{listing.page > 1 && <a href={categoryPageUrl(category.slug, filters, listing.page - 1, course)}>Anterior</a>}<span>Página {listing.page} de {listing.pages}</span>{listing.page < listing.pages && <a href={categoryPageUrl(category.slug, filters, listing.page + 1, course)}>Siguiente</a>}</nav>}
    </main></div></div></>;
}
