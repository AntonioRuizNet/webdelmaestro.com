// pages/index.js
import Head from "next/head";
import CardList from "@/components/CardList";
import StaticTopicsHome from "@/components/StaticArticles/StaticTopicsHome";
import Nav from "@/components/Nav";
import { getSeasonalTerm } from "@/lib/functions";
import { postCards, searchPosts } from "@/lib/public-articles";
import { getPublishedArticles } from "@/lib/adminpanel";
import { getStaticTopicsForHome } from "@/data/staticArticles";
import BannerTablas from "@/components/BannerTablas";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=15");
  const seasonalTerm = getSeasonalTerm();
  const articles = await getPublishedArticles();

  // OJO: para "todas", mejor usar term = "" en vez de "*"
  const [trending, interesting] = await Promise.all([
    searchPosts({
      term: seasonalTerm,
      articles,
      column: "title",
      limit: 4,
      random: true,
      exclude: ["educacion/"],
    }),
    searchPosts({
      term: "", // antes ponías "*", aquí lo hacemos "sin término"
      articles,
      column: "title",
      limit: 16,
      random: true,
      exclude: ["educacion/"],
    }),
  ]);

  const printableTopics = getStaticTopicsForHome({
    limit: 9,
    articlesPerTopic: 3,
    randomTopics: true,
    randomArticles: true,
  });

  return {
    props: {
      printableTopics,
      trending: postCards(trending),
      interesting: postCards(interesting),
    },
  };
}

export default function Home({ printableTopics, trending, interesting }) {
  const title = "Web del Maestro – Manualidades, recursos y actividades para niños";
  const description =
    "Manualidades para niños, recursos educativos y actividades creativas para el aula y casa. Descubre fichas, imprimibles y proyectos paso a paso en Web del Maestro.";
  const canonicalUrl = "https://webdelmaestro.com/";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content="Web del Maestro" />
        <meta name="google-adsense-account" content="ca-pub-0494029669278178"></meta>
        <script async custom-element="amp-auto-ads" src="https://cdn.ampproject.org/v0/amp-auto-ads-0.1.js"></script>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-0494029669278178"
          crossorigin="anonymous"
        ></script>
      </Head>
      <amp-auto-ads type="adsense" data-ad-client="ca-pub-0494029669278178"></amp-auto-ads>

      <div>
        <Nav />
        <main className="container">
          <BannerTablas />
          <StaticTopicsHome topics={printableTopics} />

          <h1>Publicaciones en tendencia</h1>
          <CardList posts={trending} gridColumns={4} />

          <h2 className="section-heading">Otras publicaciones interesantes</h2>
          <CardList posts={interesting} gridColumns={4} />
        </main>
      </div>
    </>
  );
}
