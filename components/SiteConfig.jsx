import { createContext, useContext } from "react";
const SiteConfigContext = createContext({});
export const SiteConfigProvider = SiteConfigContext.Provider;
export function useSiteConfig() { return useContext(SiteConfigContext); }
