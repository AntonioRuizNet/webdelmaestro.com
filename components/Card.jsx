import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./card.module.css";

export default function Card({ slug, title, excerpt, featured_image, published_at, published_label }) {
  const placeholderRef = useRef(null);
  const titleRef = useRef(null);
  const [fontSize, setFontSize] = useState(14);
  const [imageFailed, setImageFailed] = useState(false);
  const hasImage = Boolean(featured_image && !imageFailed);
  useEffect(() => { setImageFailed(false); }, [featured_image]);
  useEffect(() => {
    if (hasImage || !placeholderRef.current || !titleRef.current) return;
    const fit = () => {
      const box = placeholderRef.current;
      const text = titleRef.current;
      if (!box || !text) return;
      let size = 16;
      text.style.fontSize = `${size}px`;
      while (size > 1 && (text.scrollHeight > box.clientHeight - 24 || text.scrollWidth > box.clientWidth - 24)) {
        size -= 0.5;
        text.style.fontSize = `${size}px`;
      }
      setFontSize(size);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(placeholderRef.current);
    return () => observer.disconnect();
  }, [hasImage, title]);
  const shortExcerpt = excerpt && excerpt.length > 140 ? excerpt.slice(0, 137) + "..." : excerpt || "";

  const href = `/${slug}`; // ej: "educacion/dictados-6o-primaria"

  return (
    <Link href={href} className={styles.card}>
      <article className={styles.inner}>
        <div className={styles.imageWrapper}>
          {hasImage ? (
            <img src={featured_image} alt={title} className={styles.image} loading="lazy" onError={() => setImageFailed(true)} />
          ) : (
            <div ref={placeholderRef} className={styles.placeholder} aria-hidden="true"><span ref={titleRef} style={{ fontSize }}>{title}</span></div>
          )}
        </div>
        <div className={styles.content}>
          {published_label && <time className={styles.date} dateTime={published_at}>{published_label}</time>}
          <h2 className={styles.title}>{title}</h2>
          {shortExcerpt && <p className={styles.excerpt}>{shortExcerpt}</p>}
        </div>
      </article>
    </Link>
  );
}
