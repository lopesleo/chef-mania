// Café catalog: furniture, floors, walls (all skins). Pure data — imported by the game AND tools/make-sprites.mjs.
// beauty = "Beleza": more beauty → more customers + bigger tips (so skins pay back, not just cosmetics).

export const FURN = {
  // tables
  table_wood: { type: 'table', name: 'Mesa Clássica', coins: 150, beauty: 2, pal: { cloth: '#ff8aa8', top: '#fff4f7', wood: '#9a5a32' } },
  table_mint: { type: 'table', lv: 3, name: 'Mesa Menta', coins: 350, beauty: 3, pal: { cloth: '#6fd6b0', top: '#effff8', wood: '#5a6a8a' } },
  table_gold: { type: 'table', name: 'Mesa Real', gems: 60, beauty: 8, premium: true, pal: { cloth: '#8a4fd8', top: '#fff3c0', wood: '#e8b020' } },
  // chairs
  chair_wood: { type: 'chair', name: 'Cadeira Clássica', coins: 80, beauty: 1, pal: { seat: '#e8823a', wood: '#8a4e26' } },
  chair_mint: { type: 'chair', lv: 3, name: 'Cadeira Menta', coins: 180, beauty: 2, pal: { seat: '#6fd6b0', wood: '#5a6a8a' } },
  chair_royal: { type: 'chair', name: 'Trono Real', gems: 40, beauty: 6, premium: true, pal: { seat: '#8a4fd8', wood: '#e8b020' } },
  // kitchen
  stove_basic: { type: 'stove', name: 'Fogão', coins: 500, beauty: 1, pal: { body: '#d9dde8', door: '#3b3f52' } },
  stove_retro: { type: 'stove', name: 'Fogão Retrô Rosa', gems: 80, beauty: 5, premium: true, fn: { speed: 0.75, extra: 0.25 }, desc: 'Cozinha 25% mais rápido e rende +25% porções', pal: { body: '#ff9ab8', door: '#5a2a40' } },
  counter_wood: { type: 'counter', name: 'Balcão', coins: 200, beauty: 2, pal: { body: '#a8652e', top: '#f2f2f6' } },
  counter_marble: { type: 'counter', lv: 5, name: 'Balcão de Mármore', coins: 700, beauty: 4, pal: { body: '#3b3f52', top: '#ffffff' } },
  fridge: { type: 'fridge', lv: 4, name: 'Geladeira', coins: 600, beauty: 3, pal: { body: '#bfe9ff', door: '#8fcbed' } },
  // decor
  plant_fern: { type: 'plant', name: 'Samambaia', coins: 120, beauty: 3, pal: { pot: '#d9703a', leaf: '#4fbf55' } },
  plant_palm: { type: 'plant', lv: 4, name: 'Palmeira', coins: 450, beauty: 5, pal: { pot: '#f2f2f6', leaf: '#2f9f5a' } },
  lamp_floor: { type: 'lamp', lv: 2, name: 'Luminária', coins: 250, beauty: 4, pal: { shade: '#ffd54a', pole: '#3b3f52' } },
  fountain: { type: 'fountain', name: 'Fonte de Chocolate', gems: 150, beauty: 10, premium: true, fn: { coinsPerHour: 120 }, desc: 'Gera 120 moedas por hora', pal: { body: '#f2f2f6', choc: '#6a3a1e' } },
  jukebox: { type: 'jukebox', name: 'Jukebox Neon', gems: 120, beauty: 12, premium: true, pal: { body: '#ff6f91', trim: '#ffd54a' } },
};

export const FLOORS = {
  cream: { name: 'Xadrez Creme', coins: 0, beauty: 0, a: '#f6e6cf', b: '#e8cfae' },
  mint: { name: 'Menta', coins: 600, beauty: 3, a: '#d4f5e4', b: '#aee6c8' },
  diner: { name: 'Lanchonete P&B', coins: 900, beauty: 4, a: '#f7f7fa', b: '#3b3b4a' },
  wood: { name: 'Taco de Madeira', coins: 1200, beauty: 5, a: '#cf9358', b: '#b57a42', wood: true },
  royal: { name: 'Salão Real', gems: 150, beauty: 10, premium: true, a: '#7a4fc0', b: '#ffd36a' },
};

export const WALLS = {
  peach: { name: 'Pêssego', coins: 0, beauty: 0, base: '#ffd9b8', stripe: '#ffcca2', trim: '#c98a4a' },
  mint: { name: 'Listras Menta', coins: 500, beauty: 3, base: '#dff7ea', stripe: '#bdebd3', trim: '#5a8a6a' },
  sky: { name: 'Céu Azul', coins: 800, beauty: 4, base: '#d6ecff', stripe: '#d6ecff', trim: '#4a76b0' },
  brick: { name: 'Tijolinho', coins: 1100, beauty: 5, base: '#d9774e', stripe: '#c8663e', trim: '#6a3420', brick: true },
  royal: { name: 'Damasco Real', gems: 150, beauty: 10, premium: true, base: '#5a2f8a', stripe: '#6a3fa0', trim: '#ffd36a' },
};

// Stove recipes (real time, Café Mania-style): cook → servings on the counter → customers eat them.
// Saves store the INDEX of a recipe: only append, never reorder or remove. The menu sorts by cook time.
// A ladder of timers (3 min → 8 h) so there's always a dish that fits "when will I be back?" (Café Mania / Hay Day).
export const CAFE_RECIPES = [
  { name: 'Hambúrguer', img: 'dish3', min: 1, servings: 8, coins: 6, lv: 1 },
  { name: 'Pizza', img: 'dish1', min: 10, servings: 15, coins: 9, lv: 2 },
  { name: 'Bolo de Morango', img: 'recipe1', min: 60, servings: 30, coins: 12, lv: 4 },
  { name: 'Peru Assado', img: 'recipe2', min: 240, servings: 70, coins: 18, lv: 6 },
  { name: 'Salada Fresca', img: 'dish0', min: 3, servings: 10, coins: 7, lv: 2 },
  { name: 'Taco Mexicano', img: 'dish4', min: 30, servings: 22, coins: 11, lv: 3 },
  { name: 'Sushi', img: 'dish5', min: 120, servings: 45, coins: 15, lv: 5 },
  { name: 'Peixe Assado', img: 'dish6', min: 480, servings: 110, coins: 22, lv: 8 },
];

export const DEFAULT_CAFE = () => ({
  floor: 'cream', wall: 'peach', floors: ['cream'], walls: ['peach'], inv: {},
  items: [
    { id: 'stove_basic', tx: 1, ty: 0, rot: 0 }, { id: 'stove_basic', tx: 2, ty: 0, rot: 0 },
    { id: 'counter_wood', tx: 4, ty: 0, rot: 0 }, { id: 'counter_wood', tx: 5, ty: 0, rot: 0 },
    { id: 'table_wood', tx: 3, ty: 4, rot: 0 }, { id: 'chair_wood', tx: 2, ty: 4, rot: 0 }, { id: 'chair_wood', tx: 4, ty: 4, rot: 2 },
    { id: 'table_wood', tx: 5, ty: 6, rot: 0 }, { id: 'chair_wood', tx: 5, ty: 5, rot: 1 },
    { id: 'plant_fern', tx: 0, ty: 1, rot: 0 },
  ],
  servings: [], // [{ r: recipeIdx, n: count, spoilAt }]
  cash: 0, lastTs: Date.now(),
});

/** Theme bundles (real-money "restaurant skins"). Granted via PRODUCTS[*].grant.cafe */
export const THEMES = {
  themeRoyal: { floor: 'royal', wall: 'royal', inv: { table_gold: 2, chair_royal: 4, jukebox: 1 } },
  themeTurbo: { inv: { stove_retro: 2, fountain: 1 } },
};
/** Mystery box: odds shown to the player (store requirement). */
export const MYSTERY = { gems: 30, coins: 15000, pool: [
  { id: 'plant_palm', w: 30 }, { id: 'lamp_floor', w: 25 }, { id: 'table_mint', w: 20 },
  { id: 'chair_royal', w: 12 }, { id: 'table_gold', w: 8 }, { id: 'jukebox', w: 4 }, { id: 'fountain', w: 1 },
] };
