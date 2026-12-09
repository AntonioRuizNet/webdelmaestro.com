"use strict";
const tools = Object.freeze({ reservations: false, quotes_orders: false, products: false, shopify: false, assistant: true, galleries: true, projects: false, career: false, surveys: true });
async function reportCapabilities(env = process.env, request = fetch) {
  if (!env.SITE_KEY || !env.SITE_SECRET) return { ok: false, reason: "SITE_KEY o SITE_SECRET no configurados" };
  try {
    const endpoint = new URL("/api/v1/tools/capabilities", env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net");
    const response = await request(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.SITE_SECRET}` }, body: JSON.stringify({ siteKey: env.SITE_KEY, tools }), signal: AbortSignal.timeout(10000) });
    return response.ok ? { ok: true } : { ok: false, reason: `AdminPanel respondió con estado ${response.status}` };
  } catch { return { ok: false, reason: "no se pudo conectar con AdminPanel" }; }
}
if (require.main === module) reportCapabilities().then(result => { if (!result.ok) console.warn(`No se declararon las capacidades: ${result.reason}.`); });
module.exports = { reportCapabilities, tools };
