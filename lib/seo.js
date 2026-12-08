// Metadatos de los artículos: meta descripción propia y datos estructurados (JSON-LD).

export const SITE_URL = "https://webdelmaestro.com";

// Texto repetido que traen los artículos heredados de WordPress: no describe nada.
const GENERIC = /descarga\s+recursos\s+educativos\s+y\s+material\s+did[aá]ctico/i;

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", hellip: "…", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", iquest: "¿", iexcl: "¡" };
const plain = (html) => String(html || "")
  .replace(/<(script|style|figcaption)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<[^>]*>/g, " ")
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") { const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1)); return Number.isFinite(n) ? String.fromCodePoint(n) : match; }
    return ENTITIES[code.toLowerCase()] ?? match;
  })
  .replace(/\[(?:…|\.\.\.)\]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

// Recorta en una palabra completa, sin pasar de `max` caracteres.
function shorten(text, max = 155) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 60 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,;:.–-]+$/, "")}…`;
}

// Muchas descripciones son un recorte automático del artículo que empieza con un subtítulo
// pegado ("Dinosaurs Dibuja una colección…"). Se devuelve el texto sin él; null si la
// descripción no es un recorte de ese tipo.
function fromExtract(description, body) {
  const core = description.replace(/\s*(…|\.\.\.)$/, "");
  const headings = (String(body || "").match(/<h[1-4]\b[^>]*>[\s\S]*?<\/h[1-4]>/gi) || []).map(plain).filter(Boolean);
  const lead = headings.filter((heading) => core.startsWith(`${heading} `) && /^[A-ZÁÉÍÓÚÑ¿¡0-9«"“]/.test(core.slice(heading.length + 1))).sort((a, b) => b.length - a.length)[0];
  const squash = (text) => text.replace(/\s+/g, "");
  if (!lead || !squash(plain(body)).includes(squash(core))) return null;
  let text = core.slice(lead.length + 1);
  // Hasta el siguiente subtítulo.
  for (const heading of headings) {
    const at = text.indexOf(` ${heading} `);
    if (at > 0 && /[.!?:]$/.test(text.slice(0, at))) text = text.slice(0, at);
  }
  if (text.length < 40) return null;
  // Frases completas que quepan; si no hay, corte por palabra.
  const sentences = text.slice(0, 156).match(/^[\s\S]*[.!?](?=\s|$)/)?.[0];
  return sentences && sentences.length >= 50 ? sentences : shorten(text);
}

export function metaDescription(post, fallback = "Recursos y manualidades para niños en Web del Maestro") {
  const own = plain(post?.meta_description);
  if (own && !GENERIC.test(own)) return fromExtract(own, post.body) || own;
  const excerpt = plain(post?.excerpt);
  if (excerpt.length >= 50 && !GENERIC.test(excerpt)) return shorten(excerpt);
  // Primeros párrafos con texto del artículo.
  const paragraphs = (String(post?.body || "").match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || []).map(plain).filter((text) => text.length >= 40 && !GENERIC.test(text));
  const fromBody = paragraphs.slice(0, 2).join(" ");
  if (fromBody) return shorten(fromBody);
  return post?.title ? shorten(`${post.title}: recurso educativo de Web del Maestro para Infantil y Primaria.`) : fallback;
}

// El contenido heredado trae su propio <h1>: al mostrarlo se pone el título del artículo,
// para que coincida con <title>, migas y datos estructurados. No cambia nada en AdminPanel.
// Se respeta el H1 original si el título no sirve (vacío o de archivo de etiqueta) o si el
// H1 es el mismo título con un subtítulo.
const H1 = /(<h1\b[^>]*>)([\s\S]*?)<\/h1>/gi;
const ARCHIVE_TITLE = /^(etiqueta|categor[ií]a)s?\s*:/i;
const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function headingWithTitle(html, title) {
  const body = String(html || "");
  const name = String(title || "").trim();
  const first = new RegExp(H1.source, "i").exec(body);
  if (!first || !name || ARCHIVE_TITLE.test(name)) return body;
  const heading = plain(first[2]);
  const wanted = plain(escapeHtml(name));
  const lower = heading.toLowerCase();
  if (heading === wanted || [":", " –", " —", " |"].some((mark) => lower.startsWith(wanted.toLowerCase() + mark))) return body;
  let replaced = false;
  // El primero pasa a mostrar el título; las copias posteriores del encabezado antiguo sobran.
  return body.replace(H1, (match, open, inner) => {
    if (!replaced) { replaced = true; return `${open}${escapeHtml(name)}</h1>`; }
    return plain(inner) === heading ? "" : match;
  });
}

export const absoluteUrl = (url) => (url ? new URL(url, SITE_URL).href : null);

// Imagen principal: la portada o, si no hay, la primera imagen del texto (que no sea un avatar).
export function mainImage(post) {
  if (post?.featured_image) return absoluteUrl(post.featured_image);
  const match = [...String(post?.body || "").matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)].find(([, src]) => !/gravatar\.com|^data:/i.test(src));
  return match ? absoluteUrl(match[1]) : null;
}

export function articleJsonLd(post, canonicalUrl, description, category = null) {
  const image = mainImage(post);
  const published = post.published_at ? new Date(post.published_at).toISOString() : undefined;
  const organization = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Web del Maestro", url: `${SITE_URL}/` };
  const graph = [
    {
      "@type": "Article",
      "@id": `${canonicalUrl}#article`,
      headline: String(post.title || "").slice(0, 110),
      description,
      mainEntityOfPage: canonicalUrl,
      inLanguage: "es",
      ...(image ? { image: [image] } : {}),
      ...(published ? { datePublished: published, dateModified: post.modified_at ? new Date(post.modified_at).toISOString() : published } : {}),
      ...(post.category?.name ? { articleSection: post.category.name } : {}),
      author: organization,
      publisher: organization,
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        { name: "Inicio", item: `${SITE_URL}/` },
        ...(category ? [{ name: category.name, item: absoluteUrl(category.href) }] : []),
        { name: post.title, item: canonicalUrl },
      ].map((entry, index) => ({ "@type": "ListItem", position: index + 1, ...entry })),
    },
  ];
  // "<" escapado para que el texto del artículo no pueda cerrar la etiqueta <script>.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}
