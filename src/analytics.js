// Analytics stub. Swap body of track() for Firebase / GameAnalytics in production.
// Funnel events to watch: run_start, run_end, continue_*, offer_shown, offer_purchase,
// ad_rewarded_*, ad_interstitial_shown, out_of_lives, shop_open.
const KEY = 'chef_blocos_events';

export function track(event, props = {}) {
  const e = { event, ts: Date.now(), ...props };
  console.log('%c[track]', 'color:#a66cff', event, props);
  try {
    const counts = JSON.parse(localStorage.getItem(KEY) || '{}');
    counts[event] = (counts[event] || 0) + 1;
    localStorage.setItem(KEY, JSON.stringify(counts));
  } catch { /* ignore */ }
  return e;
}

export const eventCounts = () => JSON.parse(localStorage.getItem(KEY) || '{}');
