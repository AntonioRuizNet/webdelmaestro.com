import Head from "next/head";
import { ResourceNav, ResourceSidebar } from "@/components/ResourceLayout";
import CardList from "@/components/CardList";
import { categoryPath } from "@/lib/category-utils";
import styles from "@/styles/Resources.module.css";

export default function CategoryPage({ category, listing }) {
  const path = categoryPath(category.slug);
  const pageUrl = `https://webdelmaestro.com${path}${listing.page > 1 ? `?page=${listing.page}` : ""}`;
  return <><Head><title>{category.name} | Web del Maestro</title><meta name="description" content={category.description || `Recursos educativos de ${category.name}.`} /><link rel="canonical" href={pageUrl} /></Head>
    <div className={styles.page}><ResourceNav /><div className={styles.layout}><ResourceSidebar /><main className={styles.main}>
      <section className={styles.empty}><h1>{category.name}</h1>{category.description && <p>{category.description}</p>}<p>{listing.total} recursos</p></section>
      <section className={styles.related} aria-label="Artículos de la categoría"><CardList posts={listing.articles} gridColumns={3} /></section>
      {listing.pages > 1 && <nav className={styles.quickLinks} aria-label="Paginación">{listing.page > 1 && <a href={`${path}${listing.page === 2 ? "" : `?page=${listing.page - 1}`}`}>Anterior</a>}<span>Página {listing.page} de {listing.pages}</span>{listing.page < listing.pages && <a href={`${path}?page=${listing.page + 1}`}>Siguiente</a>}</nav>}
    </main></div></div></>;
}
