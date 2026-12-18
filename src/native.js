// Android-only glue (no-ops on web): back button, haptics, and local "come back" notifications —
// the retention engine of every timer game (Hay Day / Café Mania: "your food is ready!").
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { S } from './state.js';
import { ECON } from './economy.js';
import { CAFE_RECIPES } from './cafeCatalog.js';
import { FURN } from './cafeCatalog.js';
import { stoveReadyAt } from './cafeModel.js';

export const NATIVE = Capacitor.isNativePlatform();

export function haptic(strong = false) {
  if (!NATIVE) return false;
  Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
  return true;
}

/** Android back: close the top modal; in a level open the pause menu; on the café, leave the app. */
export function initNative({ onPause }) {
  if (!NATIVE) return;
  App.addListener('backButton', () => {
    const modals = document.querySelectorAll('.modal-bg');
    const top = modals[modals.length - 1];
    if (top) { const close = top.querySelector('.close'); if (close) close.click(); return; }
    if (document.getElementById('cafeEdit')) { document.querySelector('[data-a=done]')?.click(); return; }
    if (document.getElementById('hud')) { onPause(); return; }
    App.minimizeApp();
  });
  App.addListener('pause', scheduleComebacks);
  App.addListener('resume', () => LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) }).catch(() => {}));
}

/** Ask for notification permission in context (first time food goes on a stove), not at launch. */
export function askNotifications() {
  if (!NATIVE || S.notifAsked) return;
  S.notifAsked = true;
  setTimeout(() => LocalNotifications.requestPermissions().catch(() => {}), 900);
}

const IDS = [101, 102, 103, 104, 105];
async function scheduleComebacks() {
  // Never trigger the system prompt from here (pause also fires when an ad covers the game).
  try { if ((await LocalNotifications.checkPermissions()).display !== 'granted') return; } catch { return; }
  const now = Date.now(), list = [];
  const at = (ms) => new Date(Math.max(now + 60000, ms));
  // 1) first stove that will be ready
  const stoves = (S.cafe?.items || []).filter((it) => FURN[it.id]?.type === 'stove' && it.cook);
  const ready = stoves.map((it) => ({ t: stoveReadyAt(it), r: CAFE_RECIPES[it.cook.r] })).filter((x) => x.t > now).sort((a, b) => a.t - b.t)[0];
  if (ready) list.push({ id: 101, title: 'Comida pronta!', body: `${ready.r.name} saiu do fogão. Sirva antes que esfrie!`, schedule: { at: at(ready.t) } });
  // 2) before it spoils
  if (ready) list.push({ id: 102, title: 'Corra para o café!', body: `Seu prato (${ready.r.name}) vai estragar logo!`, schedule: { at: at(ready.t + Math.max(10, ready.r.min) * 60000 * 0.8) } });
  // 3) lives full again
  if (S.lives < ECON.MAX_LIVES) list.push({ id: 103, title: 'Vidas cheias!', body: 'Suas 5 vidas voltaram. Bora bater a próxima fase?', schedule: { at: at(S.livesTs + (ECON.MAX_LIVES - S.lives) * ECON.LIFE_REGEN_MS) } });
  // 4) daily reward / 5) gentle 2-day reminder
  list.push({ id: 104, title: 'Presente diário te esperando', body: 'Volte hoje para não perder sua sequência de presentes!', schedule: { at: at(now + 22 * 3600000) } });
  list.push({ id: 105, title: 'Seus clientes sentem sua falta', body: 'O caixa do café está cheio de moedas. Venha coletar!', schedule: { at: at(now + 48 * 3600000) } });
  // Inexact + allowWhileIdle: no "Alarms & reminders" settings screen, and no SCHEDULE_EXACT_ALARM
  // (Play restricts that permission to alarm/calendar apps). A few minutes of drift is fine for a game.
  for (const n of list) { n.isExactNotification = false; n.schedule.allowWhileIdle = true; n.smallIcon = 'ic_stat_icon'; }
  try { await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) }); await LocalNotifications.schedule({ notifications: list }); } catch (e) { console.warn(e); }
}
