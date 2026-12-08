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
  // Firma antigua bajo el título: autor, fecha y número de comentarios. La página ya muestra la
  // fecha de publicación. Solo se retira si al enlace del autor le sigue exactamente una fecha.
  const nextContent = node => { let next = node.nextSibling; while (next && next.nodeType === 3 && !next.textContent.trim()) next = next.nextSibling; return next; };
  document.querySelectorAll('a[href*="/author/"]').forEach(link => {
    const date = link.nextSibling;
    if (date?.nodeType !== 3 || !/^\s*\d{1,2} (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre), \d{4}\s*$/i.test(date.textContent)) return;
    let next = nextContent(date);
    if (next?.nodeName === 'I' && !next.textContent.trim() && !next.children.length) { const icon = next; next = nextContent(icon); icon.remove(); }
    if (next?.nodeName === 'A' && /#(respond|comments)$/.test(next.getAttribute('href') || '') && /^\d*$/.test(next.textContent.trim())) next.remove();
    date.remove();
    link.remove();
  });
  // Encabezados H1 repetidos: se queda el primero. Los que llevan imagen o enlace no se tocan.
  const headingKey = node => node.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
  const [firstHeading, ...otherHeadings] = document.querySelectorAll('h1');
  otherHeadings.forEach(node => {
    if (headingKey(node) === headingKey(firstHeading) && !node.querySelector('img, a, iframe, video, form, input')) node.remove();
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
    if (/^etiquetas$/i.test(text) && next?.tagName === 'UL' && [...next.children].every(item => item.children.length === 1 && item.firstElementChild.matches('a[href*="/tag/"]') && item.textContent.trim() === item.firstElementChild.textContent.trim())) {
      next.remove();
      node.remove();
    } else if (/^categor[ií]as\s*$/i.test(text)) {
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
