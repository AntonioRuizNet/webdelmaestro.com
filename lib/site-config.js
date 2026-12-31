const base = process.env.ADMINPANEL_URL || "https://adminpanel.antonioruiz.net";
let cached;
let expires = 0;
let pending;

function imageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, base);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

export async function getSiteConfig() {
  if (cached && Date.now() < expires) return cached;
  if (pending) return pending;
  if (!process.env.SITE_KEY) return {};
  pending = (async () => {
    const root = `${base}/api/v1/public/${encodeURIComponent(process.env.SITE_KEY)}`;
    const read = async (endpoint) => {
      try {
        const response = await fetch(`${root}/${endpoint}`, { signal: AbortSignal.timeout(5000) });
        return response.ok ? await response.json() : null;
      } catch { return null; }
    };
    const [businessResponse, seo, tools] = await Promise.all([read("business"), read("seo"), read("tools")]);
    const business = businessResponse?.business;
    const config = {
      logoUrl: imageUrl(business?.logoUrl),
      faviconUrl: imageUrl(business?.faviconUrl),
      // Enlace a Cursos en el menú: solo si AdminPanel lo tiene activado.
      courses: tools?.tools?.courses === true,
      seoTitle: typeof seo?.seoTitle === "string" ? seo.seoTitle.trim() : "",
      seoDescription: typeof seo?.seoDescription === "string" ? seo.seoDescription.trim() : "",
    };
    if (businessResponse || seo) { cached = config; expires = Date.now() + 60000; }
    return config;
  })();
  try { return await pending; } finally { pending = undefined; }
}
