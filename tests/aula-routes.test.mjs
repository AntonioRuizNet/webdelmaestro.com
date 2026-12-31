import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";

// Requiere `npm run build`. AdminPanel simulado en loopback.
const freePort = async () => { const server = createServer(); await new Promise((r) => server.listen(0, "127.0.0.1", r)); const { port } = server.address(); await new Promise((r) => server.close(r)); return port; };
async function startWeb(panel) {
  const port = await freePort(), base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, SITE_KEY: "test", SITE_SECRET: "secreto-del-sitio", ADMINPANEL_URL: panel }, stdio: "ignore" });
  for (let i = 0; i < 150; i++) { try { await fetch(`${base}/api/static-topics`); return { base, child }; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  child.kill(); throw new Error("Next no ha arrancado");
}
test("Cursos: apagada responde 404; encendida protege la sesión y el secreto", { timeout: 60000 }, async () => {
  const token = "a".repeat(43), calls = [];
  let finished = false;
  const lesson = { id: "l", slug: "leccion", title: "Lección", theoryHtml: "<p>Texto</p>", transcript: "", materials: [], practice: "", video: "abcdefghijk" };
  const course = (title) => ({ slug: "ia", title, summary: "Resumen", level: "inicial", minutes: 60, goals: [], coverUrl: null, coverAlt: "", modules: [{ id: "m", slug: "modulo", title: "Módulo", lessons: [lesson, { ...lesson, id: "l2", slug: "segunda", title: "Segunda", theoryHtml: "<p>Reservado</p>" }] }] });
  const panel = (enabled) => createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const reply = (value, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(value)); };
    if (req.url.endsWith("/tools")) return reply({ tools: { courses: enabled } });
    if (req.url.includes("/courses?slug=ia")) return reply(course("Curso actual"));
    if (req.url.includes("/courses?page=")) return reply({ page: 1, hasMore: false, courses: [{ ...course("Curso actual"), modules: 1, lessons: 1 }] });
    if (req.url === "/api/v1/courses") {
      const body = JSON.parse(Buffer.concat(chunks)); calls.push({ body, headers: req.headers });
      if (body.action === "login") return reply({ session: token, maxAge: 604800 });
      if (body.action === "me") return reply({ name: "A", email: "a@example.org", courses: [{ course: "ia", percent: finished ? 100 : 40, passed: finished, completed: finished ? 2 : 1, lessons: 2 }] });
      if (body.action === "enroll") return reply({ error: "Sesión no válida." }, 401);
      if (body.action === "start") return reply({ error: "Acceso denegado." }, 401);
      return reply({ course: "ia", current: false, stage: 0, percent: 0, completed: [], retryAt: null, next: 1, passed: false, ...(body.content ? { content: course("Edición anterior") } : {}) });
    }
    return reply({}, 404);
  });
  const servers = [panel(false), panel(true)];
  await Promise.all(servers.map((s) => new Promise((r) => s.listen(0, "127.0.0.1", r))));
  const [off, on] = await Promise.all(servers.map((s) => startWeb(`http://127.0.0.1:${s.address().port}`)));
  const post = (base, action, body, headers = {}) => fetch(`${base}/api/cursos/${action}`, { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin", "X-Real-IP": "203.0.113.9", ...headers }, body: JSON.stringify(body) });
  try {
    for (const path of ["/cursos", "/cursos/ia", "/cursos/ia/modulo/leccion", "/cursos/ia/prueba-1", "/cursos/acceso", "/cursos/mi-cuenta"]) assert.equal((await fetch(off.base + path)).status, 404, path);
    assert.equal((await post(off.base, "entrar", {})).status, 404);
    assert.equal(calls.length, 0);

    assert.equal((await post(on.base, "entrar", {}, { "Sec-Fetch-Site": "cross-site" })).status, 403);
    assert.equal((await fetch(`${on.base}/api/cursos/entrar`)).status, 405);
    assert.equal(calls.length, 0);
    const login = await post(on.base, "entrar", { email: "a@example.org", password: "x", siteKey: "otro", action: "issue", visitorIp: "1.1.1.1" });
    assert.deepEqual(await login.json(), { ok: true });
    assert.match(login.headers.get("set-cookie"), new RegExp(`^wdm_cursos=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure$`));
    assert.deepEqual(calls[0].body, { email: "a@example.org", password: "x", siteKey: "test", action: "login", visitorIp: "203.0.113.9" });
    assert.equal(calls[0].headers.authorization, "Bearer secreto-del-sitio");

    await post(on.base, "registrar", { email: "a@example.org", back: "https://evil.example", accessUrl: "https://evil.example" });
    assert.equal(calls.at(-1).body.accessUrl, "https://webdelmaestro.com/cursos/acceso?modo=registro&volver=%2Fcursos%2Fmi-cuenta");
    const Cookie = `wdm_cursos=${token}`;
    const page = await (await fetch(`${on.base}/cursos/ia`, { headers: { Cookie } })).text();
    assert.match(page, /Edición anterior/);
    assert.ok(!page.includes(token) && !page.includes("secreto-del-sitio"));
    const reading = await (await fetch(`${on.base}/cursos/ia/modulo/leccion`, { headers: { Cookie } })).text();
    assert.ok(reading.indexOf("<p>Texto</p>") > 0 && reading.indexOf("<p>Texto</p>") < reading.indexOf("Vídeo de apoyo"), "el texto va antes que el vídeo");
    // Sin sesión no se entra en ninguna lección ni prueba; con ella, solo en la que toca. Y su texto no viaja en ninguna página.
    const go = async (path, headers) => { const r = await fetch(`${on.base}/cursos/ia/${path}`, { headers, redirect: "manual" }); return [r.status, r.headers.get("location")]; };
    for (const path of ["modulo/leccion", "modulo/segunda", "prueba-1", "examen-final"]) assert.deepEqual(await go(path, {}), [307, `/cursos/acceso?volver=${encodeURIComponent(`/cursos/ia/${path}`)}`]);
    for (const path of ["modulo/segunda", "prueba-1", "examen-final"]) assert.deepEqual(await go(path, { Cookie }), [307, "/cursos/ia/modulo/leccion?bloqueada=1"]);
    assert.ok(!(await (await fetch(`${on.base}/cursos/ia`)).text()).includes("<p>Texto</p>".replaceAll("<", "\\u003c")));
    assert.ok(!reading.includes("Reservado") && !page.includes("Reservado"));
    // El catálogo marca los cursos empezados y terminados de quien ha entrado, y de nadie más.
    const catalog = async (headers) => (await fetch(`${on.base}/cursos`, { headers })).text();
    assert.match(await catalog({ Cookie }), />En curso</);
    assert.doesNotMatch(await catalog({}), />En curso<|Terminado/);
    finished = true;
    assert.match(await catalog({ Cookie }), /Terminado/);
    const expired = await post(on.base, "inscribir", { course: "ia" }, { Cookie });
    assert.equal(expired.status, 401);
    assert.match(expired.headers.get("set-cookie"), /Max-Age=0/);
    // Un secreto mal configurado es un fallo de la web: no cierra la sesión del alumno.
    const broken = await post(on.base, "empezar", { course: "ia", stage: 0 }, { Cookie });
    assert.equal(broken.status, 502);
    assert.equal(broken.headers.get("set-cookie"), null);
  } finally { off.child.kill(); on.child.kill(); servers.forEach((s) => { s.closeAllConnections(); s.close(); }); }
});
