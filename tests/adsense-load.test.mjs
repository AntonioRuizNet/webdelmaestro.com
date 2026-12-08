import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

// Si adsbygoogle.js va en el HTML del servidor, los anuncios automáticos insertan bloques antes
// de que React se enganche a la página y React la vuelve a dibujar entera (errores #418/#423).
test("the article template does not load AdSense from the server HTML", async () => {
  const page = await read("pages/[...slug].js");
  assert.ok(!page.includes("pagead2.googlesyndication.com"));
  assert.ok(page.includes('<meta name="google-adsense-account" content="ca-pub-0494029669278178" />'));
});

test("the ad blocks load AdSense once the page is ready", async () => {
  const placement = await read("components/AdPlacement.jsx");
  assert.ok(placement.indexOf("useEffect(") < placement.indexOf("document.head.appendChild(script)"));
  assert.ok(placement.includes("pagead/js/adsbygoogle.js?client="));
});
