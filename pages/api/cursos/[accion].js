import { accessUrl, safeReturn, SITE_URL } from "@/lib/aula";
import { callPanel, clearSession, coursesEnabled, saveSession, UNAVAILABLE } from "@/lib/aula-server";

export const config = { api: { bodyParser: { sizeLimit: "12kb" } } };

// Acción de la web → acción de AdminPanel y campos que se reenvían. Lo demás se descarta.
const ACTIONS = {
  entrar: ["login", ["email", "password"]],
  registrar: ["register", ["email"]],
  verificar: ["verify", ["email", "token", "name", "password"]],
  recuperar: ["recover", ["email"]],
  restablecer: ["reset", ["email", "token", "password"]],
  salir: ["logout", []],
  nombre: ["rename", ["name"]],
  inscribir: ["enroll", ["course"]],
  completar: ["complete", ["course", "stage", "lesson"]],
  empezar: ["start", ["course", "stage"]],
  entregar: ["submit", ["course", "attemptId", "answers"]],
  diploma: ["issue", ["course", "confirmName"]],
};
// Las peticiones deben salir de una página de esta web.
function sameSite({ headers }) {
  const site = headers["sec-fetch-site"];
  if (site) return site === "same-origin";
  try { return new URL(headers.origin).host === headers.host; } catch { return false; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Método no permitido." }); }
  const known = Object.hasOwn(ACTIONS, req.query.accion) && ACTIONS[req.query.accion];
  if (!known || !await coursesEnabled()) return res.status(404).json({ error: "No disponible." });
  const body = req.body;
  if (!sameSite(req) || !/^application\/json\b/.test(req.headers["content-type"] || "") || !body || typeof body !== "object") return res.status(403).json({ error: "Solicitud no válida." });
  const [action, names] = known;
  if (action === "verify" && body.privacyAccepted !== true) return res.status(422).json({ error: "Acepta la política de privacidad para crear la cuenta." });
  const fields = Object.fromEntries(names.filter((name) => body[name] !== undefined).map((name) => [name, body[name]]));
  // Página a la que lleva el botón del correo. La dirección la decide el servidor, no el navegador.
  if (action === "register" || action === "recover") fields.accessUrl = SITE_URL + accessUrl(safeReturn(body.back), action === "register" ? "registro" : "recuperar");
  if (action === "logout") clearSession(res);
  try {
    const response = await callPanel(req, action, fields);
    const data = await response.json();
    if (response.ok) {
      // El token se queda en la cookie: al navegador solo le llega la confirmación.
      if (data.session) { saveSession(res, data); return res.status(200).json({ ok: true }); }
      return res.status(200).json(data);
    }
    if (action === "logout") return res.status(200).json({ ok: true });
    const error = typeof data?.error === "string" ? data.error : "";
    if (response.status < 500 && error !== "Acceso denegado.") {
      if (response.status === 401 && /sesión/i.test(error)) { clearSession(res); return res.status(401).json({ error: "Tu sesión ha caducado. Vuelve a entrar.", expired: true }); }
      return res.status(response.status).json({ error: error || UNAVAILABLE });
    }
    console.error(`[cursos] ${action}: AdminPanel respondió con estado ${response.status}`);
  } catch (error) { console.error(`[cursos] ${action}: ${error?.name || "error"}`); if (action === "logout") return res.status(200).json({ ok: true }); }
  return res.status(502).json({ error: UNAVAILABLE });
}
