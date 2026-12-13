const http = require("node:http");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");

const categories = [{ name: "Infantil", slug: "infantil" }, { name: "Matemáticas", slug: "matematicas" }, { name: "Actividades", slug: "actividades" }, { name: "Inglés", slug: "ingles" }, { name: "Primaria", slug: "primaria" }];
const articles = Array.from({ length: 13 }, (_, i) => ({ title: `Ficha ${i}`, slug: `ficha-${i}`, excerpt: "Resumen", contentHtml: "<p>Contenido</p>", publishedAt: "2026-01-01T12:00:00.000Z", category: categories[1] }));
articles.push({ title: "Ficha anidada", slug: "educacion/ficha-anidada", excerpt: "Resumen", contentHtml: "<p>Contenido</p>", publishedAt: "2026-01-01T12:00:00.000Z", category: null });
const assignments = articles.map(({ slug }, i) => ({ slug, categories: categories.slice(0, i === 0 ? 3 : 2) }));
assignments[assignments.length - 1].categories = [];
const backend = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.url.endsWith("/articles")) return res.end(JSON.stringify({ articles }));
  if (req.url.endsWith("/categories")) return res.end(JSON.stringify({ categories }));
  if (req.url.endsWith("/article-categories")) return res.end(JSON.stringify({ articles: assignments }));
  res.writeHead(404).end();
});
let child;
async function main() {
  await new Promise((resolve) => backend.listen(39871, "127.0.0.1", resolve));
  child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-p", "39872"], {
    env: { ...process.env, SITE_KEY: "test", ADMINPANEL_URL: "http://127.0.0.1:39871" }, stdio: "ignore",
  });
  let response;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { response = await fetch("http://127.0.0.1:39872/infantil/?page=1", { redirect: "manual" }); break; }
    catch { await new Promise((resolve) => setTimeout(resolve, 100)); }
  }
  assert.ok(response, "Next server did not start");
  const html = await response.text();
  assert.equal(response.status, 200, `redirect to ${response.headers.get("location")}`);
  const data = JSON.parse(html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/)[1]);
  assert.equal(data.props.pageProps.listing.total, 13);
  assert.equal(data.props.pageProps.listing.pages, 2);
  assert.equal(data.props.pageProps.listing.articles.length, 12);
  assert.match(html, /href="\/infantil\/" aria-current="page">Infantil<\/a>/);
  assert.match(html, /href="\/primaria\/">Primaria<\/a>/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-label="Cerrar filtros"/);
  assert.doesNotMatch(html, /name="filter"[^>]*value="infantil"/);
  const filtered = await (await fetch("http://127.0.0.1:39872/infantil/?filter=matematicas&filter=actividades")).text();
  const filteredData = JSON.parse(filtered.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/)[1]);
  assert.equal(filteredData.props.pageProps.listing.total, 1);
  assert.equal(filteredData.props.pageProps.counts.actividades, 1);
  assert.equal(filteredData.props.pageProps.counts.matematicas, 1);
  assert.match(filtered, /href="\/primaria\/\?filter=actividades&amp;filter=matematicas"/);
  assert.match(filtered, /Aplicar filtros/);
  const empty = await (await fetch("http://127.0.0.1:39872/matematicas/?filter=ingles")).text();
  assert.match(empty, /No hay recursos que coincidan/);
  const second = await fetch("http://127.0.0.1:39872/infantil/?page=2", { redirect: "manual" });
  assert.equal(second.status, 200);
  const secondHtml = await second.text();
  const secondData = JSON.parse(secondHtml.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/)[1]);
  assert.equal(secondData.props.pageProps.listing.page, 2);
  assert.equal(secondData.props.pageProps.listing.articles.length, 1);
  assert.equal((await fetch("http://127.0.0.1:39872/infantil?page=3")).status, 404);
  assert.equal((await fetch("http://127.0.0.1:39872/ficha-0")).status, 200);
  const categoryRedirect = await fetch("http://127.0.0.1:39872/infantil?page=2", { redirect: "manual" });
  assert.equal(categoryRedirect.status, 308);
  assert.equal(categoryRedirect.headers.get("location"), "/infantil/?page=2");
  const articleRedirect = await fetch("http://127.0.0.1:39872/ficha-0/?ref=test", { redirect: "manual" });
  assert.equal(articleRedirect.status, 308);
  assert.equal(articleRedirect.headers.get("location"), "/ficha-0?ref=test");
  const nestedRedirect = await fetch("http://127.0.0.1:39872/educacion/ficha-anidada/?ref=test", { redirect: "manual" });
  assert.equal(nestedRedirect.status, 308);
  assert.equal(new URL(nestedRedirect.headers.get("location"), "http://localhost").pathname, "/educacion/ficha-anidada");
  assert.equal((await fetch("http://127.0.0.1:39872/educacion/ficha-anidada")).status, 200);
  const spoofed = await fetch("http://127.0.0.1:39872/infantil/", { headers: { "x-wdm-trailing-slash": "0" }, redirect: "manual" });
  assert.equal(spoofed.status, 200);
  for (const path of ["/buscar/?q=arte", "/generador/matematicas/?x=1", "/api/categories/?x=1"]) {
    const redirect = await fetch(`http://127.0.0.1:39872${path}`, { redirect: "manual" });
    assert.equal(redirect.status, 308, path);
    assert.ok(!new URL(redirect.headers.get("location"), "http://localhost").pathname.endsWith("/"), `${path} -> ${redirect.headers.get("location")}`);
  }
  assert.deepEqual((await (await fetch("http://127.0.0.1:39872/api/categories")).json()).categories.map((c) => c.slug), ["infantil", "matematicas", "actividades", "ingles", "primaria"]);
  const home = await (await fetch("http://127.0.0.1:39872/")).text();
  assert.ok(home.includes('href="/buscar?q=Familias"'), "Missing categories keep their search link");
  assert.doesNotMatch(home, /curso=/, "Older API payloads do not show empty course links");
  const unavailableCourse = await fetch("http://127.0.0.1:39872/buscar?curso=3", { redirect: "manual" });
  assert.equal(unavailableCourse.status, 307);
  assert.equal(unavailableCourse.headers.get("location"), "/buscar");
  console.log("Category routes and pagination: OK");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => { if (child) child.kill(); backend.close(); });
