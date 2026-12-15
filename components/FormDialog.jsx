import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { validateSubmission } from "@/lib/forms";
import styles from "./FormDialog.module.css";

// Botón que abre un formulario en un diálogo modal (se cierra con Esc, con la X o pulsando fuera).
// form: "contacto" | "error-ficha". En "error-ficha", article = { slug, title } de la ficha.
export default function FormDialog({ form, article = null, buttonLabel, buttonClassName, title, intro }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const openDialog = () => { setOpen(true); dialog.current?.showModal(); };
  return <>
    <button type="button" className={buttonClassName} aria-haspopup="dialog" onClick={openDialog}>{buttonLabel}</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <button type="button" className={styles.close} aria-label="Cerrar" onClick={() => dialog.current?.close()}>×</button>
      {open && <FormBody form={form} article={article} title={title} intro={intro} titleId={titleId} onClose={() => dialog.current?.close()} />}
    </dialog>
  </>;
}

function FormBody({ form, article, title, intro, titleId, onClose }) {
  const id = useId();
  const [values, setValues] = useState({ name: "", email: "", message: "", privacyAccepted: false });
  const [status, setStatus] = useState("idle"); // idle | sending | done
  const [error, setError] = useState({ field: "", text: "" });
  const startedAt = useRef(Date.now());
  const honeypot = useRef(null);
  const done = useRef(null);
  const fieldId = (name) => `${id}-${name}`;
  const set = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  useEffect(() => { if (status === "done") done.current?.focus(); }, [status]);

  const fail = (field, text) => { setError({ field, text }); setStatus("idle"); if (field) document.getElementById(fieldId(field))?.focus(); };

  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const payload = { form, ...values, articleSlug: article?.slug, articleTitle: article?.title, sourcePath: window.location.pathname, website: honeypot.current?.value || "", startedAt: startedAt.current };
    const check = validateSubmission(payload);
    if (check.error) return fail(check.field, check.error);
    setError({ field: "", text: "" });
    setStatus("sending");
    try {
      const response = await fetch("/api/forms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (response.ok) return setStatus("done");
      fail(response.status === 422 ? data.field || "" : "", data.error || "No hemos podido enviar tu mensaje. Inténtalo de nuevo más tarde.");
    } catch { fail("", "No hemos podido enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo."); }
  }

  if (status === "done") return <div className={styles.body} role="status">
    <h2 id={titleId} tabIndex={-1} ref={done}>¡Gracias!</h2>
    <p>{form === "error-ficha" ? "Hemos recibido tu aviso y revisaremos la ficha." : "Hemos recibido tu mensaje y te responderemos lo antes posible."}</p>
    <button type="button" className={styles.submit} onClick={onClose}>Cerrar</button>
  </div>;

  const invalid = (name) => error.field === name ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
  return <form className={styles.body} onSubmit={submit} noValidate>
    <h2 id={titleId}>{title}</h2>
    {intro && <p className={styles.intro}>{intro}</p>}
    {article && <p className={styles.article}>Ficha: <strong>{article.title || article.slug}</strong></p>}
    <label htmlFor={fieldId("name")}>Nombre</label>
    <input id={fieldId("name")} className={styles.field} autoComplete="name" maxLength={100} required autoFocus value={values.name} onChange={(event) => set("name", event.target.value)} {...invalid("name")} />
    <label htmlFor={fieldId("email")}>Correo electrónico</label>
    <input id={fieldId("email")} className={styles.field} type="email" autoComplete="email" maxLength={200} required value={values.email} onChange={(event) => set("email", event.target.value)} {...invalid("email")} />
    <label htmlFor={fieldId("message")}>{form === "error-ficha" ? "¿Qué error has visto?" : "Mensaje"}</label>
    <textarea id={fieldId("message")} className={styles.field} rows={5} maxLength={2000} required value={values.message} onChange={(event) => set("message", event.target.value)} {...invalid("message")} />
    {/* Campo trampa: las personas no lo ven; los programas de spam lo rellenan. */}
    <div className={styles.trap} aria-hidden="true"><label htmlFor={fieldId("website")}>Web</label><input id={fieldId("website")} ref={honeypot} name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
    <label className={styles.check}><input id={fieldId("privacyAccepted")} type="checkbox" checked={values.privacyAccepted} onChange={(event) => set("privacyAccepted", event.target.checked)} {...invalid("privacyAccepted")} /><span>He leído y acepto la <Link href="/politica-de-privacidad" target="_blank" rel="noopener">política de privacidad</Link></span></label>
    <p id={`${id}-error`} className={styles.error} role="alert">{error.text}</p>
    <button className={styles.submit} type="submit" disabled={status === "sending"}>{status === "sending" ? "Enviando…" : "Enviar"}</button>
  </form>;
}
