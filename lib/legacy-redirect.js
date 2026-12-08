// Old WordPress URLs that now return 404 but whose content still exists under another path.
// Only exact equivalents of the same content are accepted, never approximate matches:
//   /articulo/amp            -> /articulo             (AMP variant)
//   /educacion/articulo      -> /articulo             (old prefix)
//   /articulo/imagen         -> /articulo             (WordPress attachment page of an image of the article)
//   /seccion/articulo        -> /articulo             (same slug at the root)
// The destination must be a published article; `articleSlug(path)` returns its stored slug or null.

const decode = (value) => { try { return decodeURIComponent(value); } catch { return value; } };

/** Candidate article paths for an old URL, in order of preference. */
export function legacyCandidates(path) {
  let parts = decode(String(path)).split("/").filter(Boolean);
  if (parts.at(-1)?.toLowerCase() === "amp") parts = parts.slice(0, -1);
  if (!parts.length) return [];
  const candidates = [parts.join("/")];
  // Image page of an article whose own slug keeps the /educacion prefix.
  if (parts[0] === "educacion" && parts.length > 2) candidates.push(parts.slice(0, -1).join("/"));
  if (parts[0] === "educacion" && parts.length > 1) {
    parts = parts.slice(1);
    candidates.push(parts.join("/"));
  }
  if (parts.length > 1) candidates.push(parts.slice(0, -1).join("/"), parts.at(-1));
  return [...new Set(candidates)];
}

/** Destination path (with leading slash, URL-encoded) of the related article, or null. */
export function legacyRedirect(path, articleSlug) {
  const original = decode(String(path)).replace(/^\/+|\/+$/g, "");
  for (const candidate of legacyCandidates(path)) {
    const slug = articleSlug(candidate);
    if (!slug) continue;
    const target = decode(String(slug)).replace(/^\/+|\/+$/g, "");
    if (target && target !== original) return `/${encodeURI(target)}`;
  }
  return null;
}

/**
 * Redirect declared in AdminPanel for an old path (`redirects`: Map(path -> slug)), only if its
 * article is published (`articleSlug(slug)` returns its stored slug). Returns the destination or null.
 */
export function panelRedirect(path, redirects, articleSlug) {
  const original = decode(String(path)).normalize("NFC").replace(/^\/+|\/+$/g, "");
  const target = redirects?.get(original);
  if (!target) return null;
  const slug = articleSlug(decode(String(target)).replace(/^\/+|\/+$/g, ""));
  if (!slug) return null;
  const clean = decode(String(slug)).replace(/^\/+|\/+$/g, "");
  return clean && clean !== original ? `/${encodeURI(clean)}` : null;
}

// Old WordPress category and tag archives (cycles of Primaria, sections, tags) that have no
// article of their own: they lead to the current category page that lists the same content.
const CYCLES = new Set(["primer-ciclo", "segundo-ciclo", "tercer-ciclo"]);
const CYCLE_SUBJECTS = [
  [/^matematicas/, "matematicas"],
  [/^lengua/, "lengua"],
  [/^ingles/, "ingles"],
  [/^conocimiento-del-medio/, "ciencias"],
];
const SECTIONS = new Map([
  ["educacion-artistica", "/arte-manualidades/"],
  ["infantil/conocimiento-del-entorno", "/infantil/?filter=ciencias"],
]);

/** Destination of an old category or tag archive, or null. Articles must be resolved first. */
export function taxonomyRedirect(path) {
  const parts = decode(String(path)).toLowerCase().split("/").filter(Boolean);
  if (parts.at(-1) === "amp") parts.pop();
  if (!parts.length) return null;
  const section = SECTIONS.get(parts.join("/"));
  if (section) return section;
  if (CYCLES.has(parts[0])) {
    const subject = parts[1] && CYCLE_SUBJECTS.find(([pattern]) => pattern.test(parts[1]))?.[1];
    return subject ? `/primaria/?filter=${subject}` : "/primaria/";
  }
  if (parts[0] === "tag" && /^tablas?-del?-/.test(parts[1] || "")) return "/tablas-multiplicar-imprimir-jugar";
  return null;
}

// Slugs of July 2026 under a printable-sheets topic (/fichas/{tema}/{slug}) that no longer
// exist: they lead to the topic page. `topicExists(path)` says whether "fichas/{tema}" exists.
export function sheetTopicRedirect(path, topicExists) {
  const parts = decode(String(path)).split("/").filter(Boolean);
  if (parts.at(-1) === "amp") parts.pop();
  if (parts.length !== 3 || parts[0] !== "fichas") return null;
  const topic = `fichas/${parts[1]}`;
  return topicExists(topic) ? `/${encodeURI(topic)}` : null;
}

// Broken (truncated or misspelled) addresses that Google still requests and that match a single
// article. The ambiguous ones (como-hacer-un-, relieve-, tipos-, educacion-) stay as 404.
const TRUNCATED = new Map([
  ["las-maquinas-simples-ninos-primari", "las-maquinas-simples-ninos-primaria"],
  ["simetria-ninos-primarial", "simetria-ninos-primaria"],
  ["tipospalan", "tipos-palancas-informacion-actividades"],
  ["cmo-formarte-para-ejercer-como-docente-en-espaa", "como-formarte-para-ejercer-como-docente-en-espana"],
  ["educacion/ninos-con-tdah-en-la-escuela-y-el-papel-", "educacion/ninos-con-tdah-en-la-escuela-y-el-papel-de-los-profesores"],
]);

export function truncatedRedirect(path, articleSlug) {
  const target = TRUNCATED.get(decode(String(path)).replace(/^\/+|\/+$/g, ""));
  const slug = target && articleSlug(target);
  return slug ? `/${encodeURI(decode(String(slug)).replace(/^\/+|\/+$/g, ""))}` : null;
}
