import { callPanel, coursesEnabled, readSession, UNAVAILABLE } from "@/lib/aula-server";

// Descarga del diploma: AdminPanel comprueba que pertenece a quien tiene la sesión.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).end(); }
  const code = String(req.query.codigo || "");
  if (!/^[\w-]{20,64}$/.test(code) || !await coursesEnabled()) return res.status(404).send("Diploma no disponible.");
  if (!readSession(req)) return res.redirect(302, "/cursos/acceso");
  try {
    const response = await callPanel(req, "pdf", { code });
    if (response.ok) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="diploma.pdf"');
      return res.status(200).send(Buffer.from(await response.arrayBuffer()));
    }
    if (response.status === 401) return res.redirect(302, "/cursos/acceso");
    if (response.status === 404) return res.status(404).send("Diploma no disponible.");
    if (response.status === 429) return res.status(429).send("Has pedido varias descargas seguidas. Espera un minuto.");
    console.error(`[cursos] pdf: AdminPanel respondió con estado ${response.status}`);
  } catch (error) { console.error(`[cursos] pdf: ${error?.name || "error"}`); }
  return res.status(502).send(UNAVAILABLE);
}
