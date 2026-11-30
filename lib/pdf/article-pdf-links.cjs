const { JSDOM } = require('jsdom');

function splitTrailingPdfLinks(html) {
  const document = new JSDOM(`<body>${html || ''}</body>`).window.document;
  const body = document.body;
  const links = [];
  while (body.lastChild) {
    const node = body.lastChild;
    if (node.nodeType === 3 && !node.textContent.trim()) { node.remove(); continue; }
    if (node.nodeType !== 1) break;
    if (node.tagName === 'P' && !node.textContent.trim() && !node.querySelector('img,iframe,video,hr')) { node.remove(); continue; }
    const anchors = node.tagName === 'A' ? [node] : ['P', 'DIV'].includes(node.tagName) && node.children.length === 1 && node.firstElementChild.tagName === 'A' && node.textContent.trim() === node.firstElementChild.textContent.trim() ? [node.firstElementChild] : [];
    if (anchors.length !== 1) break;
    const anchor = anchors[0];
    const href = anchor.getAttribute('href') || '';
    let url;
    try { url = new URL(href, 'https://webdelmaestro.com'); } catch { break; }
    if (!['http:', 'https:'].includes(url.protocol) || !/\.pdf$/i.test(url.pathname)) break;
    const label = (anchor.textContent || '').trim().replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim() || 'Ficha educativa';
    const match = url.origin === 'https://adminpanel.antonioruiz.net' && url.pathname.match(/^\/api\/media\/([a-f0-9-]{36}\.pdf)$/i);
    links.unshift({ href, label, coverId: match ? match[1] : null });
    node.remove();
  }
  return { html: body.innerHTML, pdfs: links };
}
module.exports = { splitTrailingPdfLinks };

