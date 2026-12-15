import FormDialog from "@/components/FormDialog";
import styles from "./FormDialog.module.css";

// Aviso al final de cada ficha o artículo: abre el formulario "error-ficha" con la ficha ya identificada.
export default function ReportError({ slug, title }) {
  return <aside className={styles.report} aria-label="Avisar de un error">
    <strong>¿Has visto un error?</strong>
    <FormDialog form="error-ficha" article={{ slug, title }} buttonLabel="Comunícanoslo" buttonClassName={styles.reportButton} title="Avisar de un error" intro="Cuéntanos qué has encontrado en esta ficha y lo revisaremos." />
  </aside>;
}
