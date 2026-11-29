import { getSiteConfig } from "@/lib/site-config";
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const config = await getSiteConfig();
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  return res.status(200).json(config);
}
