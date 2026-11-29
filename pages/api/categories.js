import { getCategories } from "@/lib/adminpanel";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const categories = await getCategories();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=60");
    return res.status(200).json({ categories });
  } catch (error) {
    console.error("Error al cargar categorías", error);
    return res.status(503).json({ error: "No se han podido cargar las categorías." });
  }
}
