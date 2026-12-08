// Sirve las imágenes de AdminPanel desde webdelmaestro.com (ruta pública /imagenes/<hash>/<nombre>.<ext>,
// ver lib/media-urls.js y la reescritura de next.config.js).
// El nombre del fichero es solo descriptivo; la imagen se identifica por su hash (contenido inmutable),
// así que se puede cachear un año en navegadores, proxies y Google.
import { Readable } from "node:stream";

const ADMINPANEL_URL = process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net";
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

export const config = { api: { responseLimit: false } };

async function fetchMedia(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      last = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (last.ok || last.status === 404) return last;
    } catch (error) { last = null; }
  }
  return last;
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") { res.setHeader("Allow", "GET, HEAD"); return res.status(405).end(); }
  const { hash, name } = req.query;
  const ext = /^[a-z0-9-]{1,90}\.(jpg|png|webp|gif)$/.exec(String(name || ""))?.[1];
  // Identificador heredado (64 hexadecimales) o UUID de las subidas nuevas.
  if (!/^([a-f0-9]{64}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(String(hash || "")) || !ext) return res.status(404).end();
  const upstream = await fetchMedia(`${ADMINPANEL_URL}/api/media/${hash}.${ext}`);
  if (!upstream || !upstream.ok) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(upstream?.status === 404 ? 404 : 502).end();
  }
  res.setHeader("Content-Type", TYPES[ext]);
  const length = upstream.headers.get("content-length");
  if (length) res.setHeader("Content-Length", length);
  res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method === "HEAD" || !upstream.body) { upstream.body?.cancel(); return res.status(200).end(); }
  res.status(200);
  Readable.fromWeb(upstream.body).on("error", () => res.destroy()).pipe(res);
}
