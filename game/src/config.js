// Every tuning number and colour for Gobble Run in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };
export const STEP = 1 / 60;

/** The turkey: a fixed runner the world scrolls past. Sizes are its standing hitbox. */
export const TURKEY = {
  x: 320,
  minX: 190,
  maxX: 560,
  width: 92,
  height: 84,
  duckHeight: 50,
  moveSpeed: 340,
  gravity: 2100,
  jumpVelocity: -1000,
  doubleJumpVelocity: -900,
};

/** The run: three stages from the farmyard to the kitchen yard, freedom at the gate. */
export const RUN = {
  goalMeters: 1000,
  pixelsPerMeter: 50,
  startChase: 55,
  maxChase: 100,
  caughtChase: 0,
  startHearts: 3,
  cornChase: 13,
  cornScore: 25,
  passScore: 5,
  passChase: 2,
  hitChaseLoss: 24,
  hitInvulnerableSeconds: 1.3,
  mudChaseDrain: 7,
};

export const STAGES = [
  { name: "Stage 1 · The Farmyard", until: 350, baseSpeed: 335, chaseDrain: 2.1, spawnEvery: [0.95, 1.5] },
  { name: "Stage 2 · The Orchard", until: 700, baseSpeed: 385, chaseDrain: 2.7, spawnEvery: [0.8, 1.3] },
  { name: "Stage 3 · The Kitchen Yard", until: 1000, baseSpeed: 440, chaseDrain: 3.3, spawnEvery: [0.68, 1.15] },
];

/** Obstacle kinds: how big each is and how the turkey must answer it. */
export const OBSTACLES = {
  bale: { width: 74, height: 56, answer: "jump" },
  fence: { width: 96, height: 76, answer: "jump" },
  knife: { width: 64, height: 66, answer: "jump" },
  oven: { width: 104, height: 100, answer: "jump" },
  branch: { width: 130, height: 0, answer: "duck" },
  mud: { width: 150, height: 0, answer: "slow" },
};

export const PALETTE = {
  skyTop: "#f7b733",
  skyBottom: "#fde8c8",
  orchardSkyTop: "#e98a4b",
  kitchenSkyTop: "#c95d3c",
  hillFar: "#d98e4a",
  hillNear: "#b5652a",
  ground: "#8a5a2b",
  groundDark: "#6f4520",
  grass: "#7a9a3d",
  turkeyBody: "#8a5a33",
  turkeyDark: "#6e4525",
  turkeyWing: "#a06a3a",
  featherRed: "#c1442e",
  featherOrange: "#e07b39",
  featherGold: "#e8a83e",
  beak: "#f2a007",
  wattle: "#d1342c",
  farmerShirt: "#b03a2e",
  farmerPants: "#2e4a7a",
  farmerSkin: "#e8b08a",
  farmerHat: "#d9a441",
  corn: "#f7c948",
  cornHusk: "#5d8a3c",
  ink: "#2b1a10",
  paper: "#fff6e6",
  danger: "#d1342c",
};

export const FONT = {
  title: "900 92px system-ui, sans-serif",
  head: "800 40px system-ui, sans-serif",
  body: "600 22px system-ui, sans-serif",
  small: "600 17px system-ui, sans-serif",
  hud: "800 24px system-ui, sans-serif",
};
