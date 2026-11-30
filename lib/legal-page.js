import LegalDocument from "@/components/LegalDocument";
import { getLegalDocument } from "@/lib/adminpanel";

export default LegalDocument;

export function legalDocumentProps(type) {
  return async ({ res }) => {
    try {
      const document = await getLegalDocument(type);
      if (!document) return { notFound: true };
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=240");
      return { props: { document } };
    } catch (error) {
      console.error("No se pudo consultar el documento legal:", error.message);
      res.statusCode = 503;
      res.setHeader("Cache-Control", "no-store");
      return { props: { unavailable: true } };
    }
  };
}
