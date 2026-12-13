// Run with Playwright installed: node tests/responsive-ads.browser.cjs
// PLAYWRIGHT_MODULE and CHROME_PATH can point to an existing local installation.
const http = require("node:http");
const { spawn } = require("node:child_process");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const category = { name: "Primaria", slug: "primaria" };
const titles = [
  "Tablas de multiplicar del 1 al 10 en PDF",
  "Cómo escribir la carta a los Reyes Magos",
  ...Array.from({ length: 10 }, (_, i) => `Recurso educativo ${i + 1}`),
];
const articles = titles.map((title, i) => ({
  title, slug: `prueba-${i}`, publishedAt: new Date(Date.UTC(2026, 11, 12, 12, 0, 12 - i)).toISOString(),
  excerpt: "Actividades educativas", category,
}));
const mock = http.createServer((req, res) => {
  res.setHeader("content-type", "application/json");
  const path = req.url.split("?")[0];
  const payload = path.endsWith("/articles") ? { articles }
    : path.endsWith("/categories") ? { categories: [category] }
    : path.endsWith("/article-categories") ? { articles: articles.map(a => ({ slug: a.slug, categories: [category] })) }
    : path.endsWith("/article-redirects") ? { redirects: [] }
    : path.endsWith("/tools") ? { tools: {} } : {};
  res.end(JSON.stringify(payload));
});

async function run() {
  await new Promise(resolve => mock.listen(4199, "127.0.0.1", resolve));
  const next = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "-p", "3198"], {
    env: { ...process.env, SITE_KEY: "fixture", ADMINPANEL_URL: "http://127.0.0.1:4199", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  next.stderr.on("data", data => process.stderr.write(data));
  let browser;
  try {
    for (let i = 0; i < 80; i++) {
      try { if ((await fetch("http://127.0.0.1:3198/primaria/")).ok) break; } catch {}
      if (i === 79) throw new Error("Next no ha arrancado");
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    browser = await chromium.launch({
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
      headless: true, args: ["--no-sandbox"],
    });
    for (const width of [320, 360, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width < 850, hasTouch: width < 850 });
      await page.route("**/pagead2.googlesyndication.com/**", route => route.abort());
      await page.addInitScript(() => {
        // Simulate an ad with a 700px preferred width, respecting the AdSense full-width setting.
        window.adsbygoogle = [];
        window.adsbygoogle.push = function () {
          const ad = [...document.querySelectorAll(".ad-placement ins.adsbygoogle")].find(node => !node.dataset.simulated);
          if (!ad) return 0;
          ad.dataset.simulated = "yes";
          const slot = ad.parentElement.getBoundingClientRect();
          const full = ad.getAttribute("data-full-width-responsive") === "true";
          ad.style.width = `${Math.min(700, full ? window.innerWidth : slot.width)}px`;
          ad.style.height = "250px";
          if (full) ad.style.marginLeft = `${-slot.left}px`;
          ad.style.background = "#ded4ff";
          return 1;
        };
      });
      await page.goto("http://127.0.0.1:3198/primaria/", { waitUntil: "networkidle" });
      const result = await page.evaluate(() => {
        const slot = document.querySelector(".ad-placement");
        const ad = slot.querySelector("ins");
        const cards = [...document.querySelectorAll("article")];
        const box = element => {
          const r = element.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
        };
        return {
          viewport: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
          slot: box(slot), ad: box(ad), attr: ad.getAttribute("data-full-width-responsive"),
          cards: cards.map(box), titles: cards.slice(0, 2).map(card => card.textContent),
        };
      });
      const overlaps = result.cards.some(c => result.ad.top < c.bottom && result.ad.bottom > c.top && result.ad.left < c.right && result.ad.right > c.left);
      const contained = result.ad.left >= result.slot.left - 1 && result.ad.right <= result.slot.right + 1;
      console.log(JSON.stringify({ width, viewport: result.viewport, scroll: result.scroll, slot: result.slot, ad: result.ad, attr: result.attr, overlaps, titles: result.titles }));
      if (result.scroll > result.viewport || overlaps || result.cards.length < 8 ||
          (width < 850 && (!contained || result.attr !== "false")) || (width === 1280 && result.attr !== "true")) {
        throw new Error(`Verificación fallida a ${width}px`);
      }
      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    next.kill();
    mock.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
