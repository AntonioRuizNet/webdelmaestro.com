"use strict";
// Capacidades que esta web declara a AdminPanel: las claves son las que documenta su API (POST /api/v1/tools/capabilities).
const tools = Object.freeze({ reservations: false, quotes_orders: false, products: false, assistant: true, galleries: true, projects: false, career: false, surveys: true });
async function reportCapabilities(env = process.env, request = fetch) {
  if (!env.SITE_KEY || !env.SITE_SECRET) return { ok: false, reason: "SITE_KEY o SITE_SECRET no configurados" };
  try {
    const endpoint = new URL("/api/v1/tools/capabilities", env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net");
    const response = await request(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.SITE_SECRET}` }, body: JSON.stringify({ siteKey: env.SITE_KEY, tools }), signal: AbortSignal.timeout(10000) });
    if (response.ok) return { ok: true };
    // El mensaje de error de AdminPanel no contiene credenciales: se muestra para poder diagnosticar.
    const detail = await response.text().then((text) => text.replace(/\s+/g, " ").slice(0, 200)).catch(() => "");
    return { ok: false, reason: `AdminPanel respondió con estado ${response.status}${detail ? `: ${detail}` : ""}` };
  } catch { return { ok: false, reason: "no se pudo conectar con AdminPanel" }; }
}
if (require.main === module) reportCapabilities().then(result => console[result.ok ? "log" : "warn"](result.ok ? "Capacidades declaradas en AdminPanel." : `No se declararon las capacidades: ${result.reason}.`));
module.exports = { reportCapabilities, tools };
