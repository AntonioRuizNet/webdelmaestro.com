import { FaFacebookF, FaPinterestP, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import styles from "@/styles/Resources.module.css";

export default function SharePost({ title, url }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const links = [
    ["Facebook", FaFacebookF, `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    ["X", FaXTwitter, `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`],
    ["Pinterest", FaPinterestP, `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`],
    ["WhatsApp", FaWhatsapp, `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`],
  ];
  return <div className={styles.share}><strong>Compárteme:</strong><div>{links.map(([name, Icon, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Compartir en ${name}`} title={`Compartir en ${name}`}><Icon aria-hidden="true" /></a>)}</div></div>;
}
