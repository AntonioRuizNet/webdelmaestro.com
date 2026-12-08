import Link from "next/link";
import { FiSearch, FiLayers, FiArrowRight } from "react-icons/fi";
import styles from "@/styles/Resources.module.css";

export function ResultCard({ post }) {
  return <Link className={styles.resultCard} href={`/${post.slug}`}><div className={styles.thumbnail}>{post.featured_image ? <img src={post.featured_image} alt="" /> : <FiLayers aria-hidden="true" />}</div><div className={styles.resultInfo}><span className={styles.badge}>Recurso educativo</span>{post.published_label && <time className={styles.cardDate} dateTime={post.published_at}>{post.published_label}</time>}<h3>{post.title}</h3>{post.excerpt && <p>{post.excerpt}</p>}<span className={styles.view}>Ver recurso <FiArrowRight /></span></div></Link>;
}

export default function RelatedResources({ posts = [], currentSlug, limit = 3 }) {
  const items = posts.filter(post => post.slug !== currentSlug).slice(0, limit);
  if (!items.length) return null;
  return <section className={styles.related}><h2><FiSearch /> También puede interesarte</h2><div className={styles.results}>{items.map(post => <ResultCard key={post.slug} post={post} />)}</div></section>;
}
