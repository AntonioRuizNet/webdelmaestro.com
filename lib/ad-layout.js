// Reparte el HTML de un artículo en trozos para intercalar anuncios de AdSense entre ellos.
//
// Reglas (para cumplir las políticas de AdSense y no perjudicar la lectura):
// - Solo se corta entre bloques de primer nivel (párrafos, listas, figuras, tablas, citas), nunca dentro
//   de un contenedor, para no romper el HTML.
// - El primer anuncio va tras la introducción: al menos `minWordsBefore` palabras y 2 bloques.
// - Entre anuncios hay al menos `wordsPerAd` palabras de contenido.
// - Tras el último anuncio quedan al menos `minWordsAfter` palabras.
// - Nunca más de `maxAds` anuncios dentro del texto.

const CONTAINERS = new Set(["div", "section", "article", "aside", "ul", "ol", "table", "figure", "blockquote", "details", "pre", "form"]);
const BREAK_AFTER = new Set(["p", "ul", "ol", "figure", "table", "blockquote"]);

const words = (html) => html.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").split(/\s+/).filter(Boolean).length;

export function splitForAds(html, { wordsPerAd = 350, maxAds = 3, minWordsBefore = 80, minWordsAfter = 100 } = {}) {
  const source = String(html || "");
  // Posiciones donde se puede cortar: justo después de cerrar un bloque de primer nivel.
  const breaks = [];
  let depth = 0, blocks = 0;
  const tags = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>/g;
  for (let match; (match = tags.exec(source));) {
    const [, closing, rawName, selfClosing] = match;
    if (!rawName) continue; // comentario
    const name = rawName.toLowerCase();
    if (CONTAINERS.has(name) && !selfClosing) {
      if (closing) depth = Math.max(0, depth - 1); else depth += 1;
    }
    if (closing && BREAK_AFTER.has(name) && depth === 0) {
      blocks += 1;
      breaks.push({ at: match.index + match[0].length, blocks, heading: false });
    }
    // Justo antes de un subtítulo de primer nivel: el mejor sitio, no corta una explicación a medias.
    if (!closing && (name === "h2" || name === "h3") && depth === 0) breaks.push({ at: match.index, blocks, heading: true });
  }

  const total = words(source);
  const place = (candidates) => {
    const cuts = [];
    let wordsAtLast = 0;
    for (const point of candidates) {
      if (cuts.length >= maxAds) break;
      const before = words(source.slice(0, point.at));
      const needed = cuts.length === 0 ? minWordsBefore : wordsPerAd;
      if (before - wordsAtLast < needed || (cuts.length === 0 && point.blocks < 2)) continue;
      if (total - before < minWordsAfter) break;
      cuts.push(point.at);
      wordsAtLast = before;
    }
    return cuts;
  };
  // Primero se intenta antes de subtítulos; si así no cabe ningún anuncio, entre párrafos.
  const headingCuts = place(breaks.filter((point) => point.heading));
  const cuts = headingCuts.length ? headingCuts : place(breaks.filter((point) => !point.heading));

  const chunks = [];
  let start = 0;
  for (const at of cuts) { chunks.push(source.slice(start, at)); start = at; }
  chunks.push(source.slice(start));
  return chunks.filter((chunk, index) => chunk.trim() || index === 0);
}
