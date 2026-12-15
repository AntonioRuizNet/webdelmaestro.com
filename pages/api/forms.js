import { adminpanelBody, cleanSecret, createLimiter, validateSubmission, visitorIp } from "@/lib/forms";

export const config = { api: { bodyParser: { sizeLimit: "20kb" } } };

const limiter = createLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });
const UNAVAILABLE = "No hemos podido enviar tu mensaje. Inténtalo de nuevo más tarde.";

// Recibe el formulario del navegador y lo reenvía a AdminPanel con SITE_SECRET (que nunca sale del servidor).
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Método no permitido." }); }
  const result = validateSubmission(req.body);
  if (result.spam) return res.status(200).json({ ok: true });
  if (result.error) return res.status(422).json({ error: result.error, field: result.field });
  const ip = visitorIp(req.headers, req.socket?.remoteAddress);
  if (!limiter.take(ip)) return res.status(429).json({ error: "Has enviado varios mensajes seguidos. Inténtalo de nuevo en unos minutos." });
  const siteKey = process.env.SITE_KEY;
  const secret = cleanSecret(process.env.SITE_SECRET);
  if (!siteKey || !secret) { console.error("[forms] Faltan SITE_KEY o SITE_SECRET"); return res.status(503).json({ error: UNAVAILABLE }); }
  try {
    const response = await fetch(new URL("/api/v1/forms", process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net"), {
      method: "POST",
      // AdminPanel limita los envíos por IP: se le pasa la del visitante (también en el cuerpo, como visitorIp).
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}`, "X-Real-IP": ip },
      body: JSON.stringify(adminpanelBody(result.value, siteKey, ip)),
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 201 || response.status === 202) return res.status(200).json({ ok: true });
    if (response.status === 429) return res.status(429).json({ error: "Has enviado varios mensajes seguidos. Inténtalo de nuevo en unos minutos." });
    console.error(`[forms] AdminPanel respondió con estado ${response.status}`);
  } catch (error) { console.error(`[forms] No se pudo contactar con AdminPanel: ${error?.name || "error"}`); }
  return res.status(502).json({ error: UNAVAILABLE });
}
