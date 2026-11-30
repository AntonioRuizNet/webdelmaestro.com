import styles from './ArticlePdfDownloads.module.css';

export default function ArticlePdfDownloads({ pdfs }) {
  if (!pdfs?.length) return null;
  return <section className={styles.section} aria-labelledby="pdf-downloads-title">
    <h2 id="pdf-downloads-title">Fichas para descargar</h2>
    <p>Elige el cuaderno que quieras imprimir.</p>
    <div className={styles.grid}>
      {pdfs.map((pdf, index) => <article className={styles.card} key={`${pdf.href}-${index}`}>
        <div className={styles.notebook}>
          <div className={styles.spiral} aria-hidden="true" />
          {pdf.coverId ? <img alt={`Portada de ${pdf.label}`} src={`/api/pdf/cover?id=${encodeURIComponent(pdf.coverId)}`} loading="lazy" /> : <span className={styles.fallback}>PDF</span>}
        </div>
        <h3>{pdf.label}</h3>
        <a href={pdf.href} target="_blank" rel="noopener noreferrer">Abrir y descargar PDF</a>
      </article>)}
    </div>
  </section>;
}

