import { useEffect, useRef } from "react";

const client = "ca-pub-0494029669278178";

export default function AdPlacement({ slot }) {
  const ad = useRef(null);
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current || !ad.current) return;
    requested.current = true;
    if (!document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
      document.head.appendChild(script);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (error) { console.error("AdSense:", error); }
  }, []);
  return <aside className="ad-placement" aria-label="Publicidad" style={{ margin: "32px 0", overflow: "hidden" }}>
    <div style={{ color: "#666", fontSize: "12px", textAlign: "center" }}>Publicidad</div>
    <ins ref={ad} className="adsbygoogle" style={{ display: "block" }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
  </aside>;
}


