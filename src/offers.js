// Offer engine: decides WHICH offer to push and WHEN. This is the conversion funnel.
import { S, save, today, isPayer } from './state.js';
import { ECON, LADDER } from './economy.js';
import { track } from './analytics.js';

const COOLDOWN_AFTER_EXPIRY = 24 * 3600 * 1000;

export function offerState(id) {
  const o = S.offers[id];
  if (!o) return 'none';
  if (o.bought) return 'bought';
  if (o.expiresAt && Date.now() > o.expiresAt) {
    if (Date.now() > o.expiresAt + COOLDOWN_AFTER_EXPIRY) { delete S.offers[id]; save(); return 'none'; }
    return 'expired';
  }
  return 'active';
}

function open(id, durationMs) {
  S.offers[id] = { shownAt: Date.now(), expiresAt: durationMs ? Date.now() + durationMs : 0 };
  save();
}

/** Time-limited offers currently purchasable (shown as bubbles on home + top of shop). */
export function activeOffers() {
  return ['starter', ...LADDER].filter((id) => offerState(id) === 'active')
    .map((id) => ({ id, expiresAt: S.offers[id].expiresAt }));
}

/** The ladder product that comes next for this player, or null. */
function nextLadder() {
  const id = LADDER[S.ladderStep];
  return id || null;
}

export function onPurchased(id) {
  if (LADDER.includes(id) || id === 'starter') {
    if (LADDER.includes(id)) S.ladderStep = LADDER.indexOf(id) + 1;
    S.runsSinceOffer = 0;
    save();
  }
}

function popupBudget() {
  if (S.popups.day !== today()) S.popups = { day: today(), n: 0 };
  return S.popups.n < ECON.MAX_AUTO_POPUPS_PER_DAY;
}

/**
 * Called when the player returns to home after a run. Returns an offer id to auto-popup, or null.
 * Priority: starter → ladder (payers / expired starter) → full piggy → no-ads.
 */
export function pickHomePopup() {
  if (!popupBudget()) return null;
  let pick = null;

  const starter = offerState('starter');
  if (starter === 'none' && S.runs >= ECON.STARTER_AFTER_RUNS) {
    open('starter', ECON.STARTER_DURATION_MS); pick = 'starter';
  } else if (starter === 'active' && Date.now() - S.offers.starter.shownAt > 6 * 3600 * 1000) {
    S.offers.starter.shownAt = Date.now(); pick = 'starter'; // reminder before it expires
  } else if (starter === 'bought' || starter === 'expired') {
    const lad = nextLadder();
    if (lad && offerState(lad) === 'none' && S.runsSinceOffer >= 2) {
      open(lad, ECON.LADDER_DURATION_MS); pick = lad;
    }
  }

  if (!pick && S.piggy >= ECON.PIGGY_MAX && dailyOnce('piggyPopup')) pick = 'piggy';
  if (!pick && !S.noAds && S.interstitialsSeen >= ECON.NOADS_OFFER_AFTER_INTERSTITIALS && dailyOnce('noAdsPopup')) pick = 'noAds';

  if (pick) {
    S.popups.n++;
    S.runsSinceOffer = 0;
    save();
    track('offer_shown', { id: pick, trigger: 'home', payer: isPayer() });
  }
  return pick;
}

function dailyOnce(key) {
  if (S[key] === today()) return false;
  S[key] = today();
  return true;
}

/** Fail offer on game over: bigger pack for players who already paid. */
export const failOfferId = () => (isPayer() ? 'rescuePlus' : 'rescue');
