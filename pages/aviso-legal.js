export { default } from "@/lib/legal-page";
import { legalDocumentProps } from "@/lib/legal-page";
export const getServerSideProps = legalDocumentProps("legal-notice");
