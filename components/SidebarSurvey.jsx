import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiMessageSquare } from "react-icons/fi";
import { answersFromValues, missingRequired } from "@/lib/surveys";
import styles from "./SidebarSurvey.module.css";

const storageKey = (slug) => `wdm-survey:${slug}`;
const readStored = (slug) => { try { return JSON.parse(localStorage.getItem(storageKey(slug)) || "null"); } catch { return null; } };
const writeStored = (slug, value) => { try { localStorage.setItem(storageKey(slug), JSON.stringify(value)); } catch {} };
// Identificador anónimo y persistente del visitante para esta encuesta (16 a 100 caracteres [A-Za-z0-9_-]).
const newRespondentId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");

function Question({ question, value, onChange }) {
  const { id, type, label, description, options = [], maxSelections, required } = question;
  const legend = <legend>{label}{required && <abbr title="Obligatoria"> *</abbr>}{description && <small>{description}</small>}</legend>;
  if (type === "single") return <fieldset className={styles.question}>{legend}{options.map((option) => <label className={styles.choice} key={option.id}><input type="radio" name={id} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} /><span>{option.label}</span></label>)}</fieldset>;
  if (type === "multiple") {
    const chosen = Array.isArray(value) ? value : [];
    const full = maxSelections && chosen.length >= maxSelections;
    return <fieldset className={styles.question}>{legend}{options.map((option) => {
      const checked = chosen.includes(option.id);
      return <label className={styles.choice} key={option.id}><input type="checkbox" name={id} value={option.id} checked={checked} disabled={!checked && full} onChange={() => onChange(checked ? chosen.filter((item) => item !== option.id) : [...chosen, option.id])} /><span>{option.label}</span></label>;
    })}{maxSelections && !description ? <small>Elige hasta {maxSelections}.</small> : null}</fieldset>;
  }
  if (type === "rating" || type === "nps") {
    const scale = Array.from({ length: type === "nps" ? 11 : 5 }, (_, index) => index + (type === "nps" ? 0 : 1));
    return <fieldset className={styles.question}>{legend}<div className={styles.scale}>{scale.map((number) => <label key={number}><input type="radio" name={id} value={number} checked={String(value) === String(number)} onChange={() => onChange(String(number))} /><span>{number}</span></label>)}</div></fieldset>;
  }
  const Field = type === "textarea" ? "textarea" : "input";
  return <div className={styles.question}><label htmlFor={`sv-${id}`}>{label}{required && <abbr title="Obligatoria"> *</abbr>}{description && <small>{description}</small>}</label><Field id={`sv-${id}`} className={styles.field} value={value || ""} maxLength={type === "textarea" ? 5000 : 300} rows={type === "textarea" ? 3 : undefined} onChange={(event) => onChange(event.target.value)} /></div>;
}

function Results({ results }) {
  return <div className={styles.results}>{results.results.map((item) => <div key={item.questionId}><strong>{item.label}</strong>
    {item.options ? item.options.map((option) => <div className={styles.bar} key={option.id} style={{ "--share": `${Math.min(100, Math.max(0, option.percentage || 0))}%` }}><span>{option.label}</span><b>{Math.round(option.percentage || 0)}%</b></div>)
      : typeof item.average === "number" ? <p>Media: {item.average.toLocaleString("es-ES", { maximumFractionDigits: 1 })}</p> : null}</div>)}</div>;
}

export default function SidebarSurvey({ survey }) {
  const { slug, title, description, questions, thankYouMessage, collectContact, oneResponsePerVisitor, showResults, endpoint } = survey;
  const [values, setValues] = useState({});
  const [contact, setContact] = useState({ name: "", email: "", privacyAccepted: false });
  const [status, setStatus] = useState("idle"); // idle | sending | done | closed
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [results, setResults] = useState(null);
  const startedAt = useRef(0);
  const honeypot = useRef(null);

  useEffect(() => {
    startedAt.current = Date.now();
    if (readStored(slug)?.done) { setStatus("done"); setMessage("Ya has respondido a esta encuesta. ¡Gracias!"); }
  }, [slug]);
  useEffect(() => {
    if (status !== "done" || !showResults) return;
    const controller = new AbortController();
    fetch(`${endpoint}/results`, { signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((data) => { if (data?.results) setResults(data); }).catch(() => {});
    return () => controller.abort();
  }, [status, showResults, endpoint]);

  const finish = (text, remember = true) => { if (remember && oneResponsePerVisitor) writeStored(slug, { ...readStored(slug), done: true }); setMessage(text); setStatus("done"); };

  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const missing = missingRequired(questions, values);
    if (missing) return setError(`Responde a la pregunta «${missing.label}».`);
    const answers = answersFromValues(questions, values);
    if (!Object.keys(answers).length) return setError("Responde al menos una pregunta.");
    const withContact = collectContact && (contact.name.trim() || contact.email.trim());
    if (withContact && !contact.privacyAccepted) return setError("Acepta la política de privacidad para dejar tus datos o borra el nombre y el correo.");
    let stored = readStored(slug);
    if (!stored?.id) { stored = { ...stored, id: newRespondentId() }; writeStored(slug, stored); }
    setError(""); setStatus("sending");
    try {
      const response = await fetch(`${endpoint}/responses`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, respondentId: stored.id, ...(withContact ? { name: contact.name.trim(), email: contact.email.trim(), privacyAccepted: contact.privacyAccepted } : {}), sourcePath: window.location.pathname, antiSpam: { website: honeypot.current?.value || "", startedAt: startedAt.current } }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.status === 201 || response.status === 202) return finish(thankYouMessage || body.message || "¡Gracias por participar!");
      if (response.status === 409) return body.availability ? (setMessage("Esta encuesta ya no admite respuestas."), setStatus("closed")) : finish("Ya has respondido a esta encuesta. ¡Gracias!");
      if (response.status === 404) return (setMessage("Esta encuesta ya no está disponible."), setStatus("closed"));
      setError(response.status === 429 ? "Demasiados envíos seguidos. Inténtalo de nuevo en unos minutos." : response.status === 422 && body.error ? body.error : "No se ha podido enviar la respuesta. Inténtalo de nuevo.");
      setStatus("idle");
    } catch { setError("No se ha podido enviar la respuesta. Revisa tu conexión e inténtalo de nuevo."); setStatus("idle"); }
  }

  const answered = status === "done" || status === "closed";
  return <section className={`${styles.survey} ${expanded ? styles.expanded : ""}`} aria-labelledby={`survey-${slug}`}>
    <h2 id={`survey-${slug}`}><FiMessageSquare aria-hidden="true" /> {title}</h2>
    {description && <p className={styles.description}>{description}</p>}
    {answered ? <div role="status"><p className={styles.thanks}>{message}</p>{results && <Results results={results} />}</div> : <>
      <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Ocultar encuesta" : "Responder"}</button>
      <form className={styles.form} onSubmit={submit} noValidate>
        {questions.map((question) => <Question key={question.id} question={question} value={values[question.id]} onChange={(value) => setValues({ ...values, [question.id]: value })} />)}
        {collectContact && <div className={styles.contact}><p>Si quieres, déjanos tus datos (opcional).</p>
          <input className={styles.field} aria-label="Nombre" placeholder="Nombre" maxLength={100} autoComplete="name" value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} />
          <input className={styles.field} aria-label="Correo electrónico" type="email" placeholder="Correo electrónico" maxLength={200} autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} />
          <label className={styles.choice}><input type="checkbox" checked={contact.privacyAccepted} onChange={(event) => setContact({ ...contact, privacyAccepted: event.target.checked })} /><span>Acepto la <Link href="/politica-de-privacidad">política de privacidad</Link></span></label></div>}
        <input ref={honeypot} className={styles.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.submit} type="submit" disabled={status === "sending"}>{status === "sending" ? "Enviando…" : "Enviar respuesta"}</button>
      </form></>}
  </section>;
}
