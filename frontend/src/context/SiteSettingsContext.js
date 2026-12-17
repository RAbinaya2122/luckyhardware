"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsHelpers";

const SiteSettingsContext = createContext({
  settings: DEFAULT_SITE_SETTINGS,
});

export function SiteSettingsProvider({ initialSettings, children }) {
  const value = useMemo(
    () => ({
      settings: initialSettings || DEFAULT_SITE_SETTINGS,
    }),
    [initialSettings]
  );

  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
