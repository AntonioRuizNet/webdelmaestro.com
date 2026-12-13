import { useEffect, useRef } from "react";

const client = "ca-pub-0494029669278178";

// layout="in-article": bloque "In-article" de AdSense (formato fluido, pensado para ir entre párrafos).
export default function AdPlacement({ slot, layout }) {
  const ad = useRef(null);
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current || !ad.current) return;
    requested.current = true;
    // Keep responsive ads inside the content column on narrow screens.
    // The full-width expansion may extend across neighbouring cards.
    if (window.matchMedia("(max-width: 850px)").matches && layout !== "in-article") {
      ad.current.setAttribute("data-full-width-responsive", "false");
    }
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
    {layout === "in-article"
      ? <ins ref={ad} className="adsbygoogle" style={{ display: "block", textAlign: "center" }} data-ad-layout="in-article" data-ad-format="fluid" data-ad-client={client} data-ad-slot={slot} />
      : <ins ref={ad} className="adsbygoogle" style={{ display: "block" }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />}
  </aside>;
}


