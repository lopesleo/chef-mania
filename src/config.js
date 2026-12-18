// Production keys. Replace before publishing (see docs/PUBLICAR.md).
// The AdMob IDs below are Google's PUBLIC TEST IDs: safe for development, they never pay out.
export const CONFIG = {
  ADMOB: {
    APP_ID: 'ca-app-pub-3940256099942544~3347511713', // also in android/app/src/main/AndroidManifest.xml
    REWARDED: 'ca-app-pub-3940256099942544/5224354917',
    INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
    BANNER: 'ca-app-pub-3940256099942544/9214589741', // adaptive banner (test)
    TESTING: true, // set false with real IDs
  },
  // RevenueCat public SDK key (Google). Empty → store purchases disabled (the game falls back to a "Loja indisponível" message).
  REVENUECAT_GOOGLE_KEY: '',
  // Play Console product id = prefix + our product id (e.g. chefmania_gems100). All are "in-app products" (consumable unless listed below).
  PRODUCT_PREFIX: 'chefmania_',
  NON_CONSUMABLE: ['noAds', 'cashCap', 'starter', 'ladder1', 'ladder2', 'ladder3'],
};
