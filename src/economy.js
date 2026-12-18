// All tunable numbers live here → later move to Remote Config for A/B testing.

export const ECON = {
  MAX_LIVES: 5,
  LIFE_REGEN_MS: 30 * 60 * 1000, // Candy Crush / Royal Match standard: 5 lives, 30 min each
  REFILL_LIVES_GEMS: 30,
  AD_LIVES_PER_DAY: 3,

  CONTINUE_GEMS: [40, 80, 150, 250], // escalates per continue in the same level
  BOOSTER_COINS: 300,
  BOOSTER_GEMS: 25,

  COINS_PER_BOX: 2,
  GOLD_ITEM_COINS: 10,
  PIGGY_PER_ORDER: 8,
  PIGGY_MAX: 600,
  PIGGY_MIN_BREAK: 150,

  INTERSTITIAL_FROM_RUN: 3,
  INTERSTITIAL_GRACE_MS: 24 * 3600 * 1000, // no interstitials in the first 24h (Block Blast pattern)
  INTERSTITIAL_AFTER_REWARDED_MS: 30 * 1000,
  WIN_BASE_COINS: 20,
  STOVE_SPEEDUP_GEMS_PER_MIN: 0.5, // gems = ceil(minutesLeft * this), min 3

  // Win streak ("Sequência do Chef") — Royal Match's Butler's Gift / Candy Crush's winning streak:
  // consecutive wins grant free boosts at level start; failing or quitting resets it → loss aversion sells continues.
  STREAK_BOOSTS: [null, { slot: 1 }, { slot: 1, magnet: 1 }, { slot: 2, magnet: 1, hint: 1 }],
  // Hard levels pay more (Royal Match/Candy pattern) — makes paying to finish them feel worth it.
  HARD_MULT: { '': 1, 'difícil': 2, 'muito difícil': 3 },

  // Season pass ("Passe do Chef") — Royal Pass / Golden Pass: 28-day season, free + premium track.
  PASS_DAYS: 28,
  PASS_TIERS: 30,
  PASS_PTS_PER_TIER: 3, // crowns per tier; a win gives HARD_MULT crowns
  INTERSTITIAL_GAP_MS: 45 * 1000,
  NOADS_OFFER_AFTER_INTERSTITIALS: 8,

  STARTER_AFTER_RUNS: 2,
  STARTER_DURATION_MS: 48 * 3600 * 1000,
  LADDER_DURATION_MS: 24 * 3600 * 1000,
  MAX_AUTO_POPUPS_PER_DAY: 3,

  DAILY_REWARDS: [ // streak day → grant
    { coins: 100 }, { coins: 150 }, { gems: 10 }, { coins: 300 },
    { boosters: { magnet: 1, slot: 1 } }, { coins: 500 }, { gems: 40, boosters: { hint: 2 } },
  ],
  LEVEL_REWARD: (lvl) => ({ coins: 100 + lvl * 20, gems: lvl % 5 === 0 ? 25 : 5 }),
};

// Display price table (mock). Real builds use the store's localized price string.
const BRL = { 0.99: 'R$ 4,99', 1.99: 'R$ 9,99', 2.99: 'R$ 14,99', 3.99: 'R$ 19,99', 4.99: 'R$ 24,99', 9.99: 'R$ 49,99', 19.99: 'R$ 99,90', 49.99: 'R$ 249,90' };
let STORE = {}; // our product id → store's localized price string (filled by RevenueCat on device)
export const setStorePrices = (m) => { STORE = m || {}; };
// non-breaking spaces: a price never splits across two lines ("R$" / "9,99")
export const priceLabel = (usd, id) => ((id && STORE[id]) || BRL[usd] || `US$ ${usd}`).replace(/ /g, ' ');

const all = (n) => ({ magnet: n, slot: n, hint: n });

import { THEMES } from './cafeCatalog.js';

export const PRODUCTS = {
  // --- café skins (restaurant themes) ---
  themeRoyal: { usd: 9.99, title: 'Tema Café Real', icon: 'ui_vip', value: '450%', desc: 'Piso + parede Real, 2 Mesas Reais, 4 Tronos, Jukebox Neon',
    grant: { gems: 300, cafe: THEMES.themeRoyal } },
  themeTurbo: { usd: 4.99, title: 'Cozinha Turbo', icon: 'fire', value: '400%', desc: '2 Fogões Retrô (25% mais rápidos) + Fonte de Chocolate (renda passiva)',
    grant: { cafe: THEMES.themeTurbo } },
  cashCap: { usd: 1.99, title: 'Caixa Gigante', icon: 'ui_cash', oneTime: true, desc: 'O caixa acumula 24h em vez de 6h', grant: { gems: 50 } },

  // --- conversion funnel ---
  starter: { usd: 0.99, title: 'Oferta de Boas-vindas', icon: 'ui_gift', value: '900%', oneTime: true,
    grant: { gems: 200, coins: 1000, boosters: all(3), infLivesMin: 60 } },
  ladder1: { usd: 1.99, title: 'Oferta Especial', icon: 'ui_gift', value: '700%', oneTime: true,
    grant: { gems: 400, coins: 2000, boosters: all(5) } },
  ladder2: { usd: 4.99, title: 'Super Oferta', icon: 'ui_vip', value: '600%', oneTime: true,
    grant: { gems: 1100, coins: 5000, boosters: all(8), infLivesMin: 180 } },
  ladder3: { usd: 9.99, title: 'Mega Oferta', icon: 'ui_gems_l', value: '500%', oneTime: true,
    grant: { gems: 2500, coins: 12000, boosters: all(15), infLivesMin: 360 } },

  // --- fail offers (shown on game over when player lacks gems) ---
  rescue: { usd: 1.99, title: 'Pacote Resgate', icon: 'ui_buoy', value: '400%',
    grant: { gems: 150, boosters: { magnet: 2, hint: 2 } } },
  rescuePlus: { usd: 4.99, title: 'Resgate Premium', icon: 'ui_rocket', value: '500%',
    grant: { gems: 450, boosters: { magnet: 5, hint: 5, slot: 3 } } },

  // --- evergreen ---
  noAds: { usd: 3.99, title: 'Sem Anúncios', icon: 'ui_noads', grant: { noAds: true, gems: 100 } },
  infLives: { usd: 1.99, title: 'Vidas Infinitas 2h', icon: 'ui_heartinf', grant: { infLivesMin: 120 } },
  piggy: { usd: 2.99, title: 'Cofrinho', icon: 'ui_piggy', grant: {} }, // gems filled dynamically
  pass: { usd: 4.99, title: 'Passe do Chef Dourado', icon: 'ui_pass', value: '800%', desc: 'Libera a trilha dourada da temporada inteira', grant: { pass: true } },

  gems100: { usd: 0.99, title: '100 Gemas', icon: 'ui_gems_s', grant: { gems: 100 } },
  gems550: { usd: 4.99, title: '550 Gemas', icon: 'ui_gems_m', tag: '+10%', grant: { gems: 550 } },
  gems1200: { usd: 9.99, title: '1200 Gemas', icon: 'ui_gems_l', tag: 'POPULAR', grant: { gems: 1200 } },
  gems2600: { usd: 19.99, title: '2600 Gemas', icon: 'ui_gems_xl', tag: '+30%', grant: { gems: 2600 } },
  gems7000: { usd: 49.99, title: '7000 Gemas', icon: 'ui_gems_vault', tag: 'MELHOR VALOR', grant: { gems: 7000 } },
};

export const LADDER = ['ladder1', 'ladder2', 'ladder3'];

export const BOOSTERS = {
  magnet: { img: 'magnet', name: 'Ímã', desc: 'Puxa da despensa o próximo ingrediente do pedido, mesmo se estiver lá no fundo' },
  slot: { img: 'slot', name: 'Espaço Extra', desc: '+1 espaço na bancada nesta fase' },
  hint: { img: 'hint', name: 'Dica', desc: 'Mostra a melhor caixa para tocar agora' },
};
