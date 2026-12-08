/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,

  // Imágenes de AdminPanel servidas desde el dominio (ver lib/media-urls.js).
  async rewrites() {
    return [{ source: "/imagenes/:hash/:name", destination: "/api/imagenes/:hash/:name" }];
  },

  async redirects() {
    return [
      {
        source: "/api/uploads/2026/02/650d33e505615a0bdf01642c6462a55a.png",
        destination: "https://adminpanel.antonioruiz.net/api/media/a7dfdf6fd1a878855596fdb5fddb03b7d0e15768725c33e84a8963e610fdf213.png",
        permanent: false,
      },
      {
        source: "/wp-content/uploads/:path*",
        destination: "https://media.webdelmaestro.com/uploads/:path*",
        permanent: true,
      },
      {
        source: "/educacion/wp-content/uploads/:path*",
        destination: "https://media.webdelmaestro.com/uploads/:path*",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
