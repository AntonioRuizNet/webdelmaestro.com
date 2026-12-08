import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";

test("the old write routes are absent and public articles still load", { timeout: 30000 }, async () => {
  const mock = createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url.endsWith("/categories")) return res.end(JSON.stringify({ categories: [] }));
    if (req.url.endsWith("/article-redirects")) return res.end(JSON.stringify({ redirects: [{ path: "url-recuperada", slug: "articulo-comprobacion" }, { path: "sin-publicar", slug: "borrador" }] }));
    res.end(JSON.stringify({ articles: [{ title: "Artículo de comprobación", slug: "articulo-comprobacion", excerpt: "Resumen", contentHtml: "<p>Contenido</p>", coverImageUrl: null, contentImages: [], publishedAt: "2026-01-01T00:00:00Z", category: null }] }));
  });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  const mockPort = mock.address().port;
  const portServer = createServer();
  await new Promise((resolve) => portServer.listen(0, "127.0.0.1", resolve));
  const port = portServer.address().port;
  await new Promise((resolve) => portServer.close(resolve));
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, SITE_KEY: "test", ADMINPANEL_URL: `http://127.0.0.1:${mockPort}` }, stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try { await fetch(`${base}/api/static-topics`); ready = true; break; } catch { await new Promise((resolve) => setTimeout(resolve, 100)); }
    }
    assert.equal(ready, true, "Next did not start");
    assert.equal((await fetch(`${base}/api/updatePost`, { method: "POST" })).status, 404);
    assert.equal((await fetch(`${base}/api/admin/posts`)).status, 404);
    const home = await fetch(base);
    assert.equal(home.status, 200);
    const article = await fetch(`${base}/articulo-comprobacion`);
    assert.equal(article.status, 200);
    assert.match(await article.text(), /Artículo de comprobación/);
    // Old WordPress image pages and AMP variants go to their article; unknown paths stay 404.
    for (const old of ["/articulo-comprobacion/imagen-1", "/articulo-comprobacion/amp", "/educacion/articulo-comprobacion"]) {
      const moved = await fetch(`${base}${old}`, { redirect: "manual" });
      assert.equal(moved.status, 308, old);
      assert.equal(new URL(moved.headers.get("location"), base).pathname, "/articulo-comprobacion", old);
    }
    // Old URLs with a trailing slash reach their destination in a single hop.
    for (const [old, target] of [["/segundo-ciclo/seccion/articulo-comprobacion/", "/articulo-comprobacion"], ["/articulo-comprobacion/imagen-1/", "/articulo-comprobacion"], ["/educacion/articulo-comprobacion/", "/articulo-comprobacion"], ["/articulo-comprobacion/", "/articulo-comprobacion"], ["/segundo-ciclo/conocimiento-del-medio/", "/primaria/"]]) {
      const moved = await fetch(`${base}${old}`, { redirect: "manual" });
      assert.equal(moved.status, 308, old);
      assert.equal(new URL(moved.headers.get("location"), base).pathname, target, old);
    }
    // Printable-sheet topic pages exist, and July slugs under them lead to the topic.
    assert.equal((await fetch(`${base}/fichas/palabras-con-dr`)).status, 200);
    for (const old of ["/fichas/autobiografia/que-es-una-autobiografia", "/fichas/autobiografia/que-es-una-autobiografia/"]) {
      const moved = await fetch(`${base}${old}`, { redirect: "manual" });
      assert.equal(moved.status, 308, old);
      assert.equal(new URL(moved.headers.get("location"), base).pathname, "/fichas/autobiografia", old);
    }
    assert.equal((await fetch(`${base}/fichas/no-existe/algo`, { redirect: "manual" })).status, 404);
    // Unknown generators are real 404s, including the literal route pattern.
    assert.equal((await fetch(`${base}/generador/%5Bslug%5D/%5Bvariant%5D`)).status, 404);
    assert.equal((await fetch(`${base}/generador/no-existe`)).status, 404);
    assert.equal((await fetch(`${base}/generador/fichas-matematicas/sumas`)).status, 200);
    // Redirects declared in AdminPanel, only to published articles.
    const recovered = await fetch(`${base}/url-recuperada`, { redirect: "manual" });
    assert.equal(recovered.status, 308);
    assert.equal(new URL(recovered.headers.get("location"), base).pathname, "/articulo-comprobacion");
    assert.equal((await fetch(`${base}/sin-publicar`, { redirect: "manual" })).status, 404);
    assert.equal((await fetch(`${base}/no-existe/imagen-1`, { redirect: "manual" })).status, 404);
    assert.equal((await fetch(`${base}/api/uploads/missing.png`)).status, 404);
    const preserved = await fetch(`${base}/api/uploads/2026/02/650d33e505615a0bdf01642c6462a55a.png`, { redirect: "manual" });
    assert.equal(preserved.status, 307);
    assert.equal(preserved.headers.get("location"), "https://adminpanel.antonioruiz.net/api/media/a7dfdf6fd1a878855596fdb5fddb03b7d0e15768725c33e84a8963e610fdf213.png");
  } finally {
    child.kill();
    await new Promise((resolve) => mock.close(resolve));
  }
});
