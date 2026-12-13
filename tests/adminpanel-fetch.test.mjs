import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

test('coalesces concurrent requests and keeps the date publication rule', async () => {
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      const resolved = specifier.startsWith('@/lib/') ? new URL(`../${specifier.slice(2)}.js`, import.meta.url).href : specifier;
      return nextResolve(resolved, context);
    },
  });
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  let now = 100000;
  Date.now = () => now;
  const originalKey = process.env.SITE_KEY;
  process.env.SITE_KEY = 'test-key';
  let calls = 0;
  let fail = false;
  globalThis.fetch = async () => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 10));
    if (fail) throw new Error('network unavailable');
    return { ok: true, json: async () => ({ articles: [
      { title: 'Publicado', slug: 'publicado', publishedAt: '2026-01-01T00:00:00Z', courses: [6, 1, 6, 9, '2'] },
      { title: 'Sin asignación', slug: 'sin-asignacion', publishedAt: '2026-01-01T00:00:00Z' },
      { title: 'Sin fecha', slug: 'sin-fecha', publishedAt: null },
    ] }) };
  };
  try {
    const { getPublishedArticles } = await import('../lib/adminpanel.js');
    const [first, second] = await Promise.all([getPublishedArticles(), getPublishedArticles()]);
    assert.equal(calls, 1);
    assert.deepEqual(first.map(article => [article.slug, article.courses]), [['publicado', [1, 6]], ['sin-asignacion', []]]);
    assert.deepEqual(second, first);
    await getPublishedArticles();
    assert.equal(calls, 1, 'requests within the short cache period should be reused');
    now += 60001;
    await getPublishedArticles();
    assert.equal(calls, 2, 'the cache must expire');
    now += 60001;
    fail = true;
    await assert.rejects(getPublishedArticles(), /network unavailable/);
    fail = false;
    assert.equal((await getPublishedArticles()).length, 2, 'a failed request must not block a retry');
  } finally {
    hooks.deregister();
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    if (originalKey === undefined) delete process.env.SITE_KEY;
    else process.env.SITE_KEY = originalKey;
  }
});
