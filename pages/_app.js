// pages/_app.js
import "@/styles/globals.css";
import { Provider } from "react-redux";
import { store } from "@/store";
import { brand } from "@/styles/fonts";
import Head from "next/head";
import { SiteConfigProvider } from "@/components/SiteConfig";
import Script from "next/script";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { ADMINPANEL_ORIGIN, ADSENSE_PUBLISHER, GA_BOOTSTRAP, GA_MEASUREMENT_ID, startConsentBridge, startGoogleConsentMode } from "@/lib/consent-bridge";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  const newsletterContinuation = pageProps.newsletterContinuation === true;
  const [siteKey, setSiteKey] = useState(null);
  const [siteConfig, setSiteConfig] = useState(pageProps.siteConfig || {});
  useEffect(() => {
    if (newsletterContinuation) return;
    fetch("/api/site-config").then(response => response.ok ? response.json() : null)
      .then(config => { if (config) setSiteConfig(config); }).catch(() => {});
  }, [newsletterContinuation]);
  const [trackerReady, setTrackerReady] = useState(false);
  useEffect(() => {
    if (newsletterContinuation) return;
    fetch("/api/tracker-config").then((response) => response.ok ? response.json() : null)
      .then((config) => { if (config?.siteKey) setSiteKey(config.siteKey); })
      .catch(() => {});
  }, [newsletterContinuation]);
  // El tracker de AdminPanel se carga cuando ya se conoce la decisión del aviso de Google (ver lib/consent-bridge.js).
  useEffect(() => !newsletterContinuation && siteKey ? startConsentBridge(siteKey, () => setTrackerReady(true)) : undefined, [siteKey, newsletterContinuation]);
  useEffect(() => newsletterContinuation ? undefined : startGoogleConsentMode(), [newsletterContinuation]);
  return (
    <Provider store={store}>
      <SiteConfigProvider value={siteConfig}>
      {!newsletterContinuation && <>
      {/* Google Analytics (GA4) con Modo de consentimiento: la configuración va antes de cargar gtag.js */}
      <Script id="ga-consent" strategy="afterInteractive">{GA_BOOTSTRAP}</Script>
      <Script id="ga" src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      {/* Aviso de consentimiento de Google (certificado para AdSense) en todas las páginas, también las que no tienen anuncios */}
      <Script id="google-fc" src={`https://fundingchoicesmessages.google.com/i/${ADSENSE_PUBLISHER}?ers=1`} strategy="afterInteractive" />
      <Script id="google-fc-present" strategy="afterInteractive">{`(function(){function s(){if(!window.frames['googlefcPresent']){if(document.body){var i=document.createElement('iframe');i.style='width:0;height:0;border:none;z-index:-1000;left:-1000px;top:-1000px;';i.style.display='none';i.name='googlefcPresent';document.body.appendChild(i);}else{setTimeout(s,0);}}}s();})();`}</Script>
      {siteKey && trackerReady && <Script src={`${ADMINPANEL_ORIGIN}/tracker.js`} data-site-key={siteKey} strategy="afterInteractive" />}
      </>}

      <Head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#46a28d" />
        <link rel="icon" href={siteConfig.faviconUrl || "/favicon.ico"} />
      </Head>

      <div className={brand.className}>
        <Component {...pageProps} />
        {!newsletterContinuation && <Footer />}
      </div>
      </SiteConfigProvider>
    </Provider>
  );
}

