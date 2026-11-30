import { JSDOM } from "jsdom";

// Remove legacy site widgets embedded in imported article HTML, not the article itself.
export function cleanPostWidgets(html) {
  if (!html) return "";
  const dom = new JSDOM(html);
  const document = dom.window.document;
  document.querySelectorAll('#jp-relatedposts, .sharedaddy, .jp-relatedposts, .post-navigation, .nav-links, .wp-block-jetpack-subscriptions, .wp-block-jetpack-related-posts, .wp-block-jetpack-sharing-buttons').forEach(node => node.remove());
  // WordPress exports sometimes flatten these widgets into adjacent body nodes.
  document.querySelectorAll('ul').forEach(list => {
    if ([...list.querySelectorAll('a')].some(link => /[?&]share=/.test(link.getAttribute('href') || '') || /haz clic para compartir/i.test(link.textContent))) list.remove();
  });
  const authorLinks = [...document.querySelectorAll('a[href*="/author/"]')];
  const author = authorLinks.reverse().find(link => link.previousElementSibling?.tagName === 'IMG' && link.parentElement === document.body);
  if (author) {
    const avatar = author.previousElementSibling;
    const bio = author.nextElementSibling?.tagName === 'P' ? author.nextElementSibling : null;
    const card = document.createElement('aside');
    card.className = 'post-author-card';
    avatar.before(card);
    card.append(avatar);
    const details = document.createElement('div');
    details.className = 'post-author-details';
    const label = document.createElement('span');
    label.textContent = 'Sobre la autora';
    details.append(label, author);
    if (bio) {
      const duplicate = bio.querySelector('a');
      if (duplicate && duplicate.textContent.trim() === author.textContent.trim()) {
        duplicate.remove();
        if (bio.firstChild?.nodeType === 3) bio.firstChild.textContent = bio.firstChild.textContent.replace(/^\s*[–—-]\s*/, '');
        if (bio.firstElementChild?.tagName === 'BR') bio.firstElementChild.remove();
      }
      details.append(bio);
    }
    card.append(details);
  }
  const walker = document.createTreeWalker(document.body, dom.window.NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const navigation = document.createElement('nav');
  navigation.className = 'post-adjacent-links';
  navigation.setAttribute('aria-label', 'Navegación entre artículos');
  for (const node of textNodes) {
    if (!node.isConnected || node.parentElement !== document.body) continue;
    const text = node.textContent.trim();
    let next = node.nextSibling;
    while (next && next.nodeType !== 1) next = next.nextSibling;
    if (/^categor[ií]as\s*$/i.test(text)) {
      const list = next;
      if (list?.tagName === 'UL') list.remove();
      node.remove();
    } else if (/^art[ií]culo (anterior|siguiente)\s*$/i.test(text)) {
      const heading = next;
      const link = heading?.matches('h2, h3') ? heading.querySelector('a') : null;
      if (!link) continue;
      const item = document.createElement('a');
      item.href = link.getAttribute('href');
      const label = document.createElement('span');
      label.textContent = text;
      const title = document.createElement('strong');
      title.textContent = link.textContent.trim();
      item.append(label, title);
      navigation.append(item);
      heading.remove();
      node.remove();
    }
  }
  if (navigation.children.length) document.body.append(navigation);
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
