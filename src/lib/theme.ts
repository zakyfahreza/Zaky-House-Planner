export type SiteIconId =
  | "house-planner"
  | "home-warm"
  | "calendar-home"
  | "wallet-home"
  | "utensils-home"
  | "sparkles-home";

export type FontScaleId = "compact" | "normal" | "large";
export type CardDensityId = "compact" | "normal" | "spacious";

export interface SitePreferences {
  siteName: string;
  siteSubtitle: string;
  heroSubtitle: string;
  siteIcon: SiteIconId;
  fontScale: FontScaleId;
  cardDensity: CardDensityId;
}

export const DEFAULT_SITE_PREFERENCES: SitePreferences = {
  siteName: "Rumah Zaky",
  siteSubtitle: "Planner Rumah Tangga",
  heroSubtitle:
    "Kelola pemasukan, anggaran tagihan, dan menu 30 hari keluarga dalam satu halaman tenang.",
  siteIcon: "house-planner",
  fontScale: "normal",
  cardDensity: "normal",
};
