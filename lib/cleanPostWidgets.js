import { JSDOM } from "jsdom";

// Remove legacy site widgets embedded in imported article HTML, not the article itself.
export function cleanPostWidgets(html) {
  if (!html) return "";
  const dom = new JSDOM(html);
  const document = dom.window.document;
  document.querySelectorAll('#jp-relatedposts, .sharedaddy, .jp-relatedposts, .post-navigation, .nav-links, .wp-block-jetpack-subscriptions, .wp-block-jetpack-related-posts, .wp-block-jetpack-sharing-buttons').forEach(node => node.remove());
  // Imported subscription widgets can lose their original WordPress classes.
  document.querySelectorAll('p, h2, h3, h4, label').forEach(node => {
    if (!node.isConnected || !/^suscr[ií]bete y recibe las [uú]ltimas entradas en tu correo electr[oó]nico[.!]?$/i.test(node.textContent.replace(/\s+/g, ' ').trim())) return;
    const form = node.closest('form');
    if (form) { form.remove(); return; }
    const next = node.nextElementSibling;
    if (next?.matches('form')) next.remove();
    else {
      let sibling = next;
      while (sibling && /^(escribe tu correo electr[oó]nico(?:\.{3}|…)?|suscribirse)$/i.test(sibling.textContent.replace(/\s+/g, ' ').trim())) {
        const following = sibling.nextElementSibling;
        sibling.remove();
        sibling = following;
      }
    }
    node.remove();
  });
  const labels = /^(relacionado|descubre m[aá]s desde web del maestro|suscr[ií]bete(?:\.{3}|…)?|art[ií]culo anterior|comp[aá]rteme\s*:?)\s*$/i;
  document.querySelectorAll('h2, h3, h4, p, strong').forEach(node => {
    if (!node.isConnected || !labels.test(node.textContent.trim())) return;
    const block = node.closest('section, aside, .wp-block-group');
    if (block && block.textContent.trim().length < 1500 && block.querySelectorAll('h1, h2, h3, h4').length <= 1) { block.remove(); return; }
    const container = node.parentElement;
    if (container && container !== document.body && /^(DIV|NAV)$/.test(container.tagName) && container.textContent.trim().length < 1500) { container.remove(); return; }
    node.remove();
  });
  return document.body.innerHTML;
}
