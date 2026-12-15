// Comprueba en el servidor que las imágenes de las tarjetas existen, para no mostrar tarjetas con la imagen rota.
// Las imágenes propias (/imagenes/<id>/<nombre>.<ext>) se consultan en AdminPanel, que es de donde salen.

const MEDIA = /^\/imagenes\/([a-f0-9]{64}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\/[a-z0-9-]{1,90}\.(jpg|png|webp|gif)$/;
const GOOD_FOR = 6 * 3600 * 1000;
const BAD_FOR = 30 * 60 * 1000;
const cache = new Map(); // url -> { broken, expires }

// Imágenes /imagenes/...: se piden a AdminPanel; el resto de rutas propias (/uploads/...), a este mismo servidor.
const upstreamUrl = (url, base, own) => {
  const match = MEDIA.exec(url);
  if (match) return `${base}/api/media/${match[1]}.${match[2]}`;
  if (/^https?:\/\//i.test(url)) return url;
  return /^\/[^/]/.test(url) ? `${own}${url}` : null;
};

// Devuelve el conjunto de URLs con error (404, 403, 410 o que no son una imagen). Si no se puede comprobar
// (tiempo agotado, error de red o 5xx) la imagen se da por buena y no se guarda el resultado.
export async function findBrokenImages(urls, { request = fetch, base = process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net", own = `http://127.0.0.1:${process.env.PORT || 3000}`, concurrency = 12, timeoutMs = 4000, deadlineMs = 2500, now = Date.now() } = {}) {
  const broken = new Set();
  const pending = [];
  for (const url of new Set(urls.filter(Boolean))) {
    const known = cache.get(url);
    if (known && known.expires > now) { if (known.broken) broken.add(url); } else pending.push(url);
  }
  const check = async (url) => {
    const target = upstreamUrl(url, base, own);
    if (!target) return;
    try {
      const response = await request(target, { signal: AbortSignal.timeout(timeoutMs) });
      response.body?.cancel?.().catch?.(() => {});
      if (response.status >= 500) return;
      const type = response.headers?.get?.("content-type") || "";
      const isBroken = !response.ok || (type !== "" && !/^image\//i.test(type));
      cache.set(url, { broken: isBroken, expires: now + (isBroken ? BAD_FOR : GOOD_FOR) });
      if (isBroken) broken.add(url);
    } catch { /* sin respuesta: se da por buena */ }
  };
  let next = 0;
  const all = Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, async () => { while (next < pending.length) await check(pending[next++]); }));
  // La portada no espera más de deadlineMs: lo que falte se sigue comprobando y queda guardado para la próxima visita
  // (mientras tanto, el navegador oculta la tarjeta si la imagen falla).
  let timer;
  await Promise.race([all, new Promise((done) => { timer = setTimeout(done, deadlineMs); })]);
  clearTimeout(timer);
  return new Set(broken);
}

export const clearImageCheckCache = () => cache.clear();
