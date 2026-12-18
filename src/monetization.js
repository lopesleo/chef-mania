// Monetization facade. The game only talks to Ads / IAP below.
// Native (Android app): AdMob (+ UMP consent) and RevenueCat → Google Play Billing.
// Web/dev: a simulated ad screen and purchase dialog, so the whole funnel stays testable in the browser.
import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents, BannerAdPluginEvents, BannerAdPosition, BannerAdSize } from '@capacitor-community/admob';
import { Purchases, PRODUCT_CATEGORY } from '@revenuecat/purchases-capacitor';
import { S, save, grant } from './state.js';
import { ECON, PRODUCTS, priceLabel, setStorePrices } from './economy.js';
import { CONFIG } from './config.js';
import { track } from './analytics.js';
import { sfx } from './sfx.js';

export const NATIVE = Capacitor.isNativePlatform();
let adsReady = false, iapReady = false;
const storeProducts = new Map(); // our id → RevenueCat StoreProduct

/** Boot the SDKs (consent first — required for EEA/UK and good practice for LGPD). Safe to call on web. */
export async function initMonetization() {
  if (!NATIVE) return;
  try {
    const info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
    await AdMob.initialize({ initializeForTesting: CONFIG.ADMOB.TESTING });
    adsReady = true;
    preloadRewarded(); preloadInterstitial();
    AdMob.addListener(BannerAdPluginEvents.SizeChanged, (sz) => setBannerSpace(sz?.height || 0));
    Banner.sync();
  } catch (e) { console.warn('AdMob init failed', e); }
  if (CONFIG.REVENUECAT_GOOGLE_KEY) {
    try {
      await Purchases.configure({ apiKey: CONFIG.REVENUECAT_GOOGLE_KEY, appUserID: S.pid || undefined });
      const ids = Object.keys(PRODUCTS).map((id) => CONFIG.PRODUCT_PREFIX + id.toLowerCase());
      const { products } = await Purchases.getProducts({ productIdentifiers: ids, type: PRODUCT_CATEGORY.NON_SUBSCRIPTION });
      const prices = {};
      for (const p of products) { const id = Object.keys(PRODUCTS).find((k) => CONFIG.PRODUCT_PREFIX + k.toLowerCase() === p.identifier); if (id) { storeProducts.set(id, p); prices[id] = p.priceString; } }
      setStorePrices(prices); // buttons show the store's localized price
      iapReady = true;
    } catch (e) { console.warn('RevenueCat init failed', e); }
  }
}
let rewardedLoaded = false, interLoaded = false;

// ------------------------------------------------------------------ BANNER
// Adaptive banner at the bottom, like Block Blast. The game area shrinks to sit ABOVE it (never covers buttons).
// Off during the tutorial (first 3 levels) and for "Sem Anúncios" buyers.
function setBannerSpace(px) {
  document.documentElement.style.setProperty('--bh', Math.round(px) + 'px');
  window.dispatchEvent(new Event('resize'));
}
let bannerOn = false, bannerBusy = false;
export const Banner = {
  async sync() {
    if (!NATIVE || !adsReady || bannerBusy) return;
    const want = !S.noAds && (S.stage || 1) > 3;
    if (want === bannerOn) return;
    bannerBusy = true;
    try {
      if (want) {
        await AdMob.showBanner({ adId: CONFIG.ADMOB.BANNER, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: 0, isTesting: CONFIG.ADMOB.TESTING });
        track('ad_banner_show');
      } else { await AdMob.removeBanner(); setBannerSpace(0); }
      bannerOn = want;
    } catch (e) { console.warn('banner', e); }
    bannerBusy = false;
  },
};
async function preloadRewarded() { try { await AdMob.prepareRewardVideoAd({ adId: CONFIG.ADMOB.REWARDED, isTesting: CONFIG.ADMOB.TESTING }); rewardedLoaded = true; } catch { rewardedLoaded = false; setTimeout(preloadRewarded, 30000); } }
async function preloadInterstitial() { try { await AdMob.prepareInterstitial({ adId: CONFIG.ADMOB.INTERSTITIAL, isTesting: CONFIG.ADMOB.TESTING }); interLoaded = true; } catch { interLoaded = false; setTimeout(preloadInterstitial, 60000); } }

const root = () => document.getElementById('ui');

function fakeScreen(html, seconds, canSkip = false) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'fake';
    el.innerHTML = html + `<div class="cd">${seconds}</div>` + (canSkip ? `<button class="btn gray small" data-x>Fechar (sem recompensa)</button>` : '');
    root().appendChild(el);
    let t = seconds;
    const cd = el.querySelector('.cd');
    const iv = setInterval(() => {
      t--; cd.textContent = t;
      if (t <= 0) { clearInterval(iv); el.remove(); resolve(true); }
    }, 1000);
    el.querySelector('[data-x]')?.addEventListener('click', () => { clearInterval(iv); el.remove(); resolve(false); });
  });
}

export const Ads = {
  /** Rewarded video. Resolves true if the reward must be granted. */
  async rewarded(placement) {
    track('ad_rewarded_start', { placement });
    if (NATIVE) {
      if (!adsReady || !rewardedLoaded) { track('ad_rewarded_unavailable', { placement }); toastMsg('Nenhum vídeo disponível agora. Tente em instantes!'); if (adsReady) preloadRewarded(); return false; }
      let earned = false;
      const h = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { earned = true; });
      try { await AdMob.showRewardVideoAd(); } catch (e) { console.warn(e); }
      h.remove(); rewardedLoaded = false; preloadRewarded();
      track(earned ? 'ad_rewarded_complete' : 'ad_rewarded_skip', { placement });
      if (earned) { S.lastRewardedAt = Date.now(); save(); }
      return earned;
    }
    const ok = await fakeScreen(`<div><img src="sprites/ui_tv.svg" style="width:22cqw;display:block;margin:0 auto 2cqw">ANÚNCIO RECOMPENSADO<br><small>(simulado — ${placement})</small></div>`, 3, true);
    track(ok ? 'ad_rewarded_complete' : 'ad_rewarded_skip', { placement });
    if (ok) { S.lastRewardedAt = Date.now(); save(); }
    return ok;
  },

  canInterstitial() {
    if (S.noAds) return false;
    if (S.runs < ECON.INTERSTITIAL_FROM_RUN) return false;
    if (Date.now() - S.installTs < ECON.INTERSTITIAL_GRACE_MS) return false;
    if (Date.now() - (S.lastRewardedAt || 0) < ECON.INTERSTITIAL_AFTER_REWARDED_MS) return false;
    return Date.now() - S.lastInterstitialAt > ECON.INTERSTITIAL_GAP_MS;
  },

  async interstitial(placement) {
    if (!this.canInterstitial()) return false;
    S.lastInterstitialAt = Date.now();
    S.interstitialsSeen++;
    save();
    track('ad_interstitial_shown', { placement, n: S.interstitialsSeen });
    if (NATIVE) {
      if (!adsReady || !interLoaded) return false;
      try { await AdMob.showInterstitial(); } catch (e) { console.warn(e); }
      interLoaded = false; preloadInterstitial();
      return true;
    }
    await fakeScreen(`<div><img src="sprites/ui_ad.svg" style="width:22cqw;display:block;margin:0 auto 2cqw">ANÚNCIO<br><small>(intersticial simulado)</small></div>`, 2);
    return true;
  },
};

export const IAP = {
  /** Purchase a product id. Resolves true on success and applies the grant. */
  purchase(id, extraGrant = null) {
    const p = PRODUCTS[id];
    track('iap_start', { id, usd: p.usd });
    if (NATIVE) return nativePurchase(id, extraGrant);
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal-bg';
      el.style.zIndex = 55;
      el.innerHTML = `<div class="modal"><h2>Google Play</h2>
        <p><img src="sprites/${p.icon || 'ui_gift'}.svg" style="width:16cqw;display:block;margin:0 auto"><b>${p.title}</b></p><div class="big" style="font-size:9cqw">${priceLabel(p.usd)}</div>
        <p style="opacity:.6;font-size:3.2cqw">Compra simulada — nenhuma cobrança real</p>
        <div class="row"><button class="btn gray" data-no>Cancelar</button><button class="btn green" data-yes>Comprar</button></div></div>`;
      root().appendChild(el);
      el.querySelector('[data-no]').onclick = () => { el.remove(); track('iap_cancel', { id }); resolve(false); };
      el.querySelector('[data-yes]').onclick = () => {
        el.remove();
        deliver(id, extraGrant);
        resolve(true);
      };
    });
  },

  // Restores non-consumables (Sem Anúncios, Caixa Gigante) on a new install.
  async restore() {
    track('iap_restore');
    if (!NATIVE || !iapReady) return true;
    try {
      const { customerInfo } = await Purchases.restorePurchases();
      const owned = new Set(customerInfo.allPurchasedProductIdentifiers || []);
      for (const id of CONFIG.NON_CONSUMABLE) if (owned.has(CONFIG.PRODUCT_PREFIX + id.toLowerCase())) { if (PRODUCTS[id].grant.noAds) S.noAds = true; (S.offers[id] ||= {}).bought = true; }
      save();
    } catch (e) { console.warn(e); }
    return true;
  },
};

/** Apply a successful purchase (shared by store + simulated purchases). */
function deliver(id, extraGrant) {
  const p = PRODUCTS[id];
  grant(p.grant);
  if (extraGrant) grant(extraGrant);
  S.purchases.push({ id, usd: p.usd, ts: Date.now() });
  S.spentUsd = +(S.spentUsd + p.usd).toFixed(2);
  if (p.oneTime) (S.offers[id] ||= {}).bought = true;
  save();
  sfx.buy();
  track('iap_purchase', { id, usd: p.usd, totalSpent: S.spentUsd, nth: S.purchases.length });
}
async function nativePurchase(id, extraGrant) {
  const product = storeProducts.get(id);
  if (!iapReady || !product) { toastMsg('Loja indisponível no momento. Verifique sua conexão.'); track('iap_unavailable', { id }); return false; }
  try {
    await Purchases.purchaseStoreProduct({ product });
    deliver(id, extraGrant);
    return true;
  } catch (e) {
    if (!e?.userCancelled) { console.warn('purchase failed', e); toastMsg('A compra não foi concluída.'); }
    track('iap_cancel', { id, err: e?.code });
    return false;
  }
}
function toastMsg(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; root().appendChild(t); setTimeout(() => t.remove(), 2400);
}
