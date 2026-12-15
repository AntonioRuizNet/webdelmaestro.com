import { useEffect, useId, useRef, useState } from "react";
import { FiBook, FiBookOpen, FiCalendar, FiCopy, FiGrid, FiPrinter, FiZap } from "react-icons/fi";
import styles from "./HomeBlocks.module.css";

const ICONS = { zap: FiZap, calendar: FiCalendar, course: FiBookOpen, print: FiPrinter, subject: FiGrid, series: FiCopy, reading: FiBook };

// Tarjeta de un artículo. Si la imagen falla en el navegador, la tarjeta se oculta.
function Card({ item }) {
  const [broken, setBroken] = useState(false);
  const image = useRef(null);
  // Una imagen que ya falló antes de que la página se hidratara no vuelve a avisar con onError.
  useEffect(() => { if (image.current?.complete && image.current.naturalWidth === 0) setBroken(true); }, []);
  if (broken) return null;
  return <a className={styles.card} href={`/${item.slug}`}>
    <img ref={image} src={item.featured_image} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
    {item.badge && <span className={styles.badge}>{item.badge}</span>}
    <strong>{item.title}</strong>
    {item.label && <time dateTime={item.published_at}>{item.label}</time>}
  </a>;
}

function Block({ block }) {
  const headingId = useId();
  const [active, setActive] = useState(0);
  const tabs = block.tabs || null;
  const current = tabs ? tabs[Math.min(active, tabs.length - 1)] : block;
  const Icon = ICONS[block.icon] || FiGrid;
  const select = (event, index) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    setActive(next);
    document.getElementById(`${headingId}-tab-${next}`)?.focus();
  };
  return <section className={styles.block} aria-labelledby={headingId}>
    <div className={styles.heading}><h2 id={headingId}><span><Icon aria-hidden="true" /></span> {block.title}</h2>{current.href && <a href={current.href}>Ver más</a>}</div>
    {block.note && <p className={styles.note}>{block.note}</p>}
    {tabs && <div className={styles.tabs} role="tablist" aria-label={block.title}>{tabs.map((tab, index) => <button key={tab.id} type="button" role="tab" id={`${headingId}-tab-${index}`} aria-selected={tab === current} aria-controls={`${headingId}-panel`} tabIndex={tab === current ? 0 : -1} onClick={() => setActive(index)} onKeyDown={(event) => select(event, index)}>{tab.label}</button>)}</div>}
    <div className={styles.grid} id={`${headingId}-panel`} {...(tabs ? { role: "tabpanel", "aria-labelledby": `${headingId}-tab-${tabs.indexOf(current)}` } : {})}>{current.items.map((item) => <Card key={`${current.id || block.id}-${item.slug}`} item={item} />)}</div>
  </section>;
}

export default function HomeBlocks({ blocks = [] }) {
  if (!blocks.length) return null;
  return <div className={styles.blocks}>{blocks.map((block) => <Block key={block.id} block={block} />)}</div>;
}
