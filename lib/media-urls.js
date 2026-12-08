// Imágenes de AdminPanel servidas desde el dominio de la web con un nombre descriptivo.
//
// AdminPanel guarda las imágenes como /api/media/<sha256>.<ext> (sin nombre y con
// "Cache-Control: private, no-store"). Para Google Imágenes conviene que estén en
// webdelmaestro.com, con un nombre que describa la imagen y que se puedan cachear:
//   https://adminpanel…/api/media/<hash>.jpg?resize=700%2C350&ssl=1
//   → /imagenes/<hash>/numeros-para-imprimir.jpg
// pages/api/imagenes/[hash]/[name].js sirve el fichero (ver la reescritura en next.config.js).

export const MEDIA_PATH = "/imagenes";
const IMAGE_EXT = "jpg|jpeg|png|webp|gif";
// Dos formatos de identificador: las imágenes heredadas (64 hexadecimales) y las subidas nuevas (UUID).
const MEDIA_ID = "[a-f0-9]{64}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
const PANEL_MEDIA = new RegExp(`(?:https?://[a-z0-9.-]+(?::[0-9]+)?)?/api/media/(${MEDIA_ID})\\.(${IMAGE_EXT})(?:\\?[^\\s"'<>]*)?`, "gi");

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const decodeEntities = (text) => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
  if (code[0] === "#") { const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1)); return Number.isFinite(n) ? String.fromCodePoint(n) : match; }
  return ENTITIES[code.toLowerCase()] ?? match;
});

// "Números grandes para imprimir" → "numeros-grandes-para-imprimir"
export function mediaSlug(text, fallback = "imagen") {
  const slug = decodeEntities(String(text || "")).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/ñ/g, "n").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
  return slug || (fallback === "imagen" ? "imagen" : mediaSlug(fallback));
}

// Convierte una URL de AdminPanel en la ruta propia; deja igual cualquier otra URL.
export function localMediaUrl(url, description) {
  if (typeof url !== "string") return url ?? null;
  PANEL_MEDIA.lastIndex = 0;
  const match = PANEL_MEDIA.exec(url);
  if (!match || match.index !== 0 || match[0].length !== url.length) return url;
  return `${MEDIA_PATH}/${match[1].toLowerCase()}/${mediaSlug(description)}.${match[2].toLowerCase() === "jpeg" ? "jpg" : match[2].toLowerCase()}`;
}

const replaceAll = (text, name) => text.replace(PANEL_MEDIA, (whole, hash, ext) => `${MEDIA_PATH}/${hash.toLowerCase()}/${name}.${ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase()}`);

// Reescribe las imágenes de AdminPanel dentro del HTML de un artículo.
// Cada <img> toma el nombre de su texto alternativo (o del título del artículo);
// el resto de referencias (enlaces a la imagen, fondos…) toman el título.
export function localizeMediaHtml(html, title) {
  const source = String(html || "");
  if (!source.includes("/api/media/")) return source;
  const fallback = mediaSlug(title);
  return source
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const alt = /\balt\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
      const altText = alt ? (alt[2] ?? alt[3] ?? "") : "";
      return replaceAll(tag, altText.trim() ? mediaSlug(altText) : fallback);
    })
    .replace(PANEL_MEDIA, (whole) => replaceAll(whole, fallback));
}
