// Formularios de contacto y de aviso de error: validación, cuerpo para AdminPanel y antispam.
// La ruta de servidor pages/api/forms.js los reenvía a AdminPanel con SITE_SECRET, que nunca llega al navegador.

export const SITE_URL = "https://webdelmaestro.com";
// formName que AdminPanel muestra en Administración > Mensajes.
export const FORMS = ["contacto", "error-ficha"];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG = /^[A-Za-z0-9._~%\-\/]{1,300}$/;
const text = (value, max) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
const fail = (field, error) => ({ field, error });

// Valida lo que envía el navegador. Devuelve { value } o { field, error }; { spam: true } si el campo trampa viene relleno.
export function validateSubmission(input) {
  const body = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const form = text(body.form, 40);
  if (!FORMS.includes(form)) return fail("form", "Formulario no válido.");
  if (text(body.website, 250)) return { spam: true };
  const name = text(body.name, 100);
  if (name.length < 2) return fail("name", "Escribe tu nombre.");
  const email = text(body.email, 200);
  if (!EMAIL.test(email)) return fail("email", "Escribe un correo electrónico válido.");
  const message = text(body.message, 2000);
  if (message.length < 10) return fail("message", form === "error-ficha" ? "Cuéntanos el error con al menos 10 caracteres." : "Escribe un mensaje de al menos 10 caracteres.");
  if (body.privacyAccepted !== true) return fail("privacyAccepted", "Acepta la política de privacidad para enviar el mensaje.");
  const articleSlug = text(body.articleSlug, 300).replace(/^\/+|\/+$/g, "");
  if (form === "error-ficha" && !SLUG.test(articleSlug)) return fail("form", "No se ha podido identificar la ficha.");
  const sourcePath = text(body.sourcePath, 300);
  const startedAt = Number.isFinite(body.startedAt) ? body.startedAt : null;
  return { value: { form, name, email, message, articleSlug: SLUG.test(articleSlug) ? articleSlug : "", articleTitle: text(body.articleTitle, 200), sourcePath: sourcePath.startsWith("/") ? sourcePath : "/", startedAt } };
}

// Cuerpo de POST /api/v1/forms de AdminPanel. Todos los campos de `fields` aparecen en Mensajes.
// visitorIp: IP del visitante; AdminPanel la usa para su límite de envíos (el proxy oculta la de este servidor).
export function adminpanelBody(value, siteKey, visitorIp = "") {
  const articleUrl = value.articleSlug ? `${SITE_URL}/${value.articleSlug}` : "";
  const fields = value.form === "error-ficha"
    ? { subject: `Aviso de error: ${value.articleTitle || value.articleSlug}`.slice(0, 200), message: value.message, articleUrl, ...(value.articleTitle ? { articleTitle: value.articleTitle } : {}) }
    : { subject: "Mensaje de contacto", message: value.message };
  return { siteKey, formName: value.form, name: value.name, email: value.email, fields, sourcePath: value.sourcePath, ...(visitorIp && visitorIp !== "unknown" ? { visitorIp } : {}), antiSpam: { website: "", honeypot: "", ...(value.startedAt ? { startedAt: value.startedAt } : {}) } };
}

// Quita espacios, saltos de línea y comillas que se cuelan al pegar el valor en el panel de despliegue.
export const cleanSecret = (value) => String(value || "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();

// Misma regla que AdminPanel: x-real-ip y, si no, el último valor de x-forwarded-for (el que añade el proxy de confianza).
export function visitorIp(headers, socketAddress) {
  const one = (value) => String(Array.isArray(value) ? value[0] : value || "").trim();
  const real = one(headers["x-real-ip"]).slice(0, 100);
  if (real) return real;
  const forwarded = one(headers["x-forwarded-for"]).split(",").at(-1).trim().slice(0, 100);
  return forwarded || socketAddress || "unknown";
}

// Límite en memoria por clave (IP): como el de AdminPanel, 5 envíos cada 10 minutos.
export function createLimiter({ limit = 5, windowMs = 600000 } = {}) {
  const hits = new Map();
  return {
    take(key, now = Date.now()) {
      for (const [other, times] of hits) { const recent = times.filter((time) => now - time < windowMs); if (recent.length) hits.set(other, recent); else hits.delete(other); }
      const recent = hits.get(key) || [];
      if (recent.length >= limit) return false;
      hits.set(key, [...recent, now]);
      return true;
    },
  };
}
