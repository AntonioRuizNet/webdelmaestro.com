import Head from "next/head";
import Nav from "@/components/Nav";
import styles from "./LegalDocument.module.css";

export default function LegalDocument({ document, unavailable }) {
  const title = document?.title || "Documento no disponible";
  return (
    <>
      <Head><title>{title} | Web del Maestro</title><meta name="robots" content={unavailable ? "noindex" : "index, follow"} /></Head>
      <Nav />
      <main className={styles.main}>
        {unavailable ? <h1>Documento no disponible temporalmente</h1> : <><h1>{document.title}</h1><div className={styles.content} dangerouslySetInnerHTML={{ __html: document.contentHtml }} /></>}
      </main>
    </>
  );
}
