import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, AulaPage, useAction } from "@/components/Aula";
import { accessUrl, safeReturn } from "@/lib/aula";
import { coursesEnabled, readSession } from "@/lib/aula-server";
import styles from "@/styles/Aula.module.css";

const TITLES = { entrar: "Entrar", registro: "Crear cuenta", recuperar: "Recuperar la contraseña" };

export default function Acceso({ mode, back }) {
  return <AulaPage key={mode} title={`${TITLES[mode]} · Cursos`} path="/cursos/acceso" index={false} crumbs={[["Cursos", "/cursos"], [TITLES[mode]]]}>
    <div className={styles.narrow}><h1>{TITLES[mode]}</h1>
      {mode !== "recuperar" && <nav className={styles.tabs} aria-label="Acceso"><Link href={accessUrl(back)} aria-current={mode === "entrar" ? "page" : undefined}>Entrar</Link><Link href={accessUrl(back, "registro")} aria-current={mode === "registro" ? "page" : undefined}>Crear cuenta</Link></nav>}
      <AccessForm mode={mode} back={back} /></div></AulaPage>;
}
function AccessForm({ mode, back }) {
  const router = useRouter(), { send, busy, error } = useAction();
  const [sent, setSent] = useState(false);
  const [values, setValues] = useState({ email: "", password: "", token: "", name: "", privacyAccepted: false });
  const field = (name) => ({ value: values[name], onChange: (event) => setValues({ ...values, [name]: event.target.value }) });
  const login = mode === "entrar", register = mode === "registro";
  const requestCode = async () => { if (await send(register ? "registrar" : "recuperar", { email: values.email })) setSent(true); };
  async function submit(event) {
    event.preventDefault();
    if (!login && !sent) return requestCode();
    const { email, password, name, privacyAccepted } = values, token = values.token.trim();
    const done = await send(login ? "entrar" : register ? "verificar" : "restablecer", login ? { email, password } : register ? { email, password, token, name, privacyAccepted } : { email, password, token });
    if (done) router.replace(back);
  }
  return <form className={styles.form} onSubmit={submit}>
    <label>Correo electrónico<input type="email" name="email" autoComplete="email" required maxLength={254} readOnly={sent} {...field("email")} /></label>
    {!login && !sent && <p>Te enviaremos un código para comprobar que el correo es tuyo.</p>}
    {sent && <><p role="status">Si el correo es válido, recibirás un código en unos minutos. Caduca a los 15 minutos. Revisa también la carpeta de correo no deseado.</p>
      <label>Código recibido<input name="token" autoComplete="one-time-code" required minLength={43} maxLength={60} {...field("token")} /></label></>}
    {sent && register && <label>Nombre y apellidos<input name="name" autoComplete="name" required minLength={2} maxLength={100} {...field("name")} /><small>Es el nombre que aparecerá en tu diploma.</small></label>}
    {(login || sent) && <label>{mode === "recuperar" ? "Contraseña nueva" : "Contraseña"}<input type="password" name="password" autoComplete={login ? "current-password" : "new-password"} required minLength={12} maxLength={128} {...field("password")} />{!login && <small>Entre 12 y 128 caracteres.</small>}</label>}
    {sent && register && <label className={styles.check}><input type="checkbox" required checked={values.privacyAccepted} onChange={(event) => setValues({ ...values, privacyAccepted: event.target.checked })} /><span>He leído y acepto la <a href="/politica-de-privacidad" target="_blank" rel="noopener">política de privacidad</a>.</span></label>}
    <Alert>{error}</Alert>
    <button className={styles.primary} disabled={busy}>{busy ? "Un momento…" : login ? "Entrar" : !sent ? "Enviar código" : register ? "Crear cuenta" : "Guardar y entrar"}</button>
    {sent && <button type="button" className={styles.secondary} disabled={busy} onClick={() => setSent(false)}>Cambiar el correo o pedir otro código</button>}
    {login && <Link href={accessUrl(back, "recuperar")}>He olvidado mi contraseña</Link>}
    {mode === "recuperar" && <Link href={accessUrl(back)}>Volver a entrar</Link>}
  </form>;
}
export async function getServerSideProps({ req, query }) {
  if (!await coursesEnabled()) return { notFound: true };
  const back = safeReturn(query.volver), mode = Object.hasOwn(TITLES, query.modo) ? query.modo : "entrar";
  return readSession(req) ? { redirect: { destination: back, permanent: false } } : { props: { mode, back } };
}
