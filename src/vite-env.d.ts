/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** AdSense publisher id, e.g. ca-pub-1234567890123456 */
  readonly VITE_ADSENSE_CLIENT?: string;
  /** AdSense ad-unit ids for the two fixed banner slots. */
  readonly VITE_ADSENSE_SLOT_TOP?: string;
  readonly VITE_ADSENSE_SLOT_BOTTOM?: string;
  /** Google Ad Manager rewarded ad unit path, e.g. /1234567/type-or-die-rewarded */
  readonly VITE_GAM_REWARDED_AD_UNIT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
