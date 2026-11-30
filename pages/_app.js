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
import ArticleRecommender from "@/components/ArticleRecommender";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  const [siteKey, setSiteKey] = useState(null);
  const [siteConfig, setSiteConfig] = useState(pageProps.siteConfig || {});
  useEffect(() => {
    fetch("/api/site-config").then(response => response.ok ? response.json() : null)
      .then(config => { if (config) setSiteConfig(config); }).catch(() => {});
  }, []);
  useEffect(() => {
    fetch("/api/tracker-config").then((response) => response.ok ? response.json() : null)
      .then((config) => { if (config?.siteKey) setSiteKey(config.siteKey); })
      .catch(() => {});
  }, []);
  return (
    <Provider store={store}>
      <SiteConfigProvider value={siteConfig}>
      {siteKey && <Script src="https://adminpanel.antonioruiz.net/tracker.js" data-site-key={siteKey} strategy="afterInteractive" />}

      <Head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#46a28d" />
        <link rel="icon" href={siteConfig.faviconUrl || "/favicon.ico"} />
      </Head>

      <div className={brand.className}>
        <Component {...pageProps} />
        <Footer />
        <ArticleRecommender />
      </div>
      </SiteConfigProvider>
    </Provider>
  );
}

