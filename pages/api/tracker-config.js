export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  if (!process.env.SITE_KEY) return res.status(503).json({ error: "SITE_KEY no configurada" });
  res.setHeader("Cache-Control", "public, max-age=300");
  return res.status(200).json({ siteKey: process.env.SITE_KEY });
}
