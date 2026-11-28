// Gobble Run's rules and state, with no drawing and no browser in it: the turkey, the farmer's
// chase, the obstacles and corn that scroll past, the three stages, collisions, score, hearts
// and the two endings. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sound, screens) without the world knowing about either.

import { FIELD, OBSTACLES, RUN, STAGES, TURKEY } from "./config.js";
import { createRandom, range } from "./random.js";

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_STAGE = 8;
export const EVENT_JUMP = 16;

const OBSTACLE_KINDS = ["bale", "fence", "knife", "oven", "branch", "mud"];

/** Which obstacle kinds can appear in each stage, and how often each is picked. */
const STAGE_KINDS = [
  { bale: 0.36, fence: 0.32, mud: 0.32 },
  { bale: 0.22, fence: 0.22, knife: 0.2, branch: 0.18, mud: 0.18 },
  { bale: 0.15, fence: 0.17, knife: 0.22, oven: 0.24, branch: 0.12, mud: 0.1 },
];

function pickKind(next, stageIndex) {
  const weights = STAGE_KINDS[stageIndex];
  let roll = next();
  for (const kind of OBSTACLE_KINDS) {
    const weight = weights[kind] ?? 0;
    if (roll < weight) return kind;
    roll -= weight;
  }
  return "bale";
}

/** A fresh run: the turkey at the start line, the farmer a few strides behind. */
export function createWorld(seed) {
  const next = createRandom(seed);
  const state = {
    time: 0,
    distancePx: 0,
    scoreBonus: 0,
    hearts: RUN.startHearts,
    chase: RUN.startChase,
    stageIndex: 0,
    over: null,
    turkey: { x: TURKEY.x, lift: 0, vy: 0, jumps: 0, ducking: false, invulnerable: 0, runPhase: 0 },
    obstacles: [],
    corns: [],
    spawnTimer: 0.7,
    cornTimer: 1.4,
  };
  return {
    state,
    next,
    reset(newSeed) {
      const fresh = createWorld(newSeed ?? seed);
      state.time = fresh.state.time;
      state.distancePx = 0;
      state.scoreBonus = 0;
      state.hearts = RUN.startHearts;
      state.chase = RUN.startChase;
      state.stageIndex = 0;
      state.over = null;
      state.turkey = fresh.state.turkey;
      state.obstacles = [];
      state.corns = [];
      state.spawnTimer = 0.7;
      state.cornTimer = 1.4;
      this.next = fresh.next;
    },
  };
}

/** The run's distance in whole metres. */
export function distanceMeters(state) {
  return Math.floor(state.distancePx / RUN.pixelsPerMeter);
}

/** The score: ten points a metre, plus the bonuses gathered on the way. */
export function score(state) {
  return distanceMeters(state) * 10 + state.scoreBonus;
}

/** The stage the run has reached, from its distance. */
function stageFor(meters) {
  if (meters >= STAGES[1].until) return 2;
  if (meters >= STAGES[0].until) return 1;
  return 0;
}

function turkeyBox(state) {
  const turkey = state.turkey;
  const height = turkey.ducking && turkey.lift === 0 ? TURKEY.duckHeight : TURKEY.height;
  const bottom = FIELD.groundY - turkey.lift;
  return { left: turkey.x - TURKEY.width / 2, right: turkey.x + TURKEY.width / 2, top: bottom - height, bottom };
}

function overlapsX(box, x, width, shrink) {
  return x + shrink < box.right && x + width - shrink > box.left;
}

/**
 * Advance the run one step. `input` is { left, right, duck, jump } with jump true only on the
 * step the press lands. Returns the EVENT_* flags for what happened in this step.
 */
export function stepWorld(world, dt, input) {
  const state = world.state;
  if (state.over) return 0;
  let events = 0;
  state.time += dt;
  const turkey = state.turkey;
  const stage = STAGES[state.stageIndex];

  // The turkey's own movement: run sideways a little, duck, and jump (twice, if it flaps).
  if (input.left) turkey.x = Math.max(TURKEY.minX, turkey.x - TURKEY.moveSpeed * dt);
  if (input.right) turkey.x = Math.min(TURKEY.maxX, turkey.x + TURKEY.moveSpeed * dt);
  turkey.ducking = Boolean(input.duck) && turkey.lift === 0;
  if (input.jump) {
    if (turkey.lift === 0) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.jumps = 1;
      events |= EVENT_JUMP;
    } else if (turkey.jumps === 1) {
      turkey.vy = TURKEY.doubleJumpVelocity;
      turkey.jumps = 2;
      events |= EVENT_JUMP;
    }
  }
  if (turkey.lift > 0 || turkey.vy < 0) {
    turkey.vy += TURKEY.gravity * dt;
    turkey.lift -= turkey.vy * dt;
    if (turkey.lift <= 0) {
      turkey.lift = 0;
      turkey.vy = 0;
      turkey.jumps = 0;
    }
  }
  turkey.runPhase += dt * (turkey.lift === 0 ? 13 : 4);
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

  // Mud underfoot slows the whole world; everything else scrolls at the stage's speed.
  const box = turkeyBox(state);
  let inMud = false;
  for (const obstacle of state.obstacles) {
    if (obstacle.kind === "mud" && turkey.lift === 0 && overlapsX(box, obstacle.x, obstacle.width, 6)) inMud = true;
  }
  const speed = stage.baseSpeed + distanceMeters(state) * 0.07;
  const scroll = speed * (inMud ? 0.55 : 1) * dt;
  state.distancePx += scroll;

  // Spawning: obstacles on one timer, corn on another, both from the seeded generator.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const kind = pickKind(world.next, state.stageIndex);
    state.obstacles.push({ kind, x: FIELD.width + 60, width: OBSTACLES[kind].width, passed: false });
    const [lo, hi] = stage.spawnEvery;
    state.spawnTimer = range(world.next, lo, hi) * (335 / speed);
  }
  state.cornTimer -= dt;
  if (state.cornTimer <= 0) {
    state.corns.push({ x: FIELD.width + 60, lift: world.next() < 0.5 ? 26 : 100, taken: false });
    state.cornTimer = range(world.next, 1.7, 3.4);
  }

  // Scroll the world past, collect corn, and judge the obstacles.
  for (const obstacle of state.obstacles) {
    obstacle.x -= scroll;
    if (!obstacle.passed && obstacle.x + obstacle.width < box.left) {
      obstacle.passed = true;
      if (obstacle.kind !== "mud") {
        state.scoreBonus += RUN.passScore;
        state.chase = Math.min(RUN.maxChase, state.chase + RUN.passChase);
      }
    }
  }
  state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > -80);
  for (const corn of state.corns) {
    corn.x -= scroll;
    if (!corn.taken && Math.abs(corn.x - turkey.x) < 52 && Math.abs(turkey.lift + TURKEY.height / 2 - corn.lift) < 62) {
      corn.taken = true;
      state.scoreBonus += RUN.cornScore;
      state.chase = Math.min(RUN.maxChase, state.chase + RUN.cornChase);
      events |= EVENT_CORN;
    }
  }
  state.corns = state.corns.filter((corn) => !corn.taken && corn.x > -60);

  // Collisions: a ground obstacle is cleared by jumping it, a branch by ducking (or a high
  // jump), and running into either costs a heart and lets the farmer lunge closer.
  if (turkey.invulnerable <= 0) {
    for (const obstacle of state.obstacles) {
      let hit = false;
      if (obstacle.kind === "branch") {
        const branchTop = FIELD.groundY - 128;
        const branchBottom = FIELD.groundY - 62;
        hit = overlapsX(box, obstacle.x, obstacle.width, 10) && box.top < branchBottom && box.bottom > branchTop;
      } else if (obstacle.kind !== "mud") {
        hit = overlapsX(box, obstacle.x, obstacle.width, 13) && turkey.lift < OBSTACLES[obstacle.kind].height - 12;
      }
      if (hit) {
        state.hearts -= 1;
        state.chase -= RUN.hitChaseLoss;
        turkey.invulnerable = RUN.hitInvulnerableSeconds;
        events |= EVENT_HIT;
        break;
      }
    }
  }

  // The farmer: he gains while the turkey dawdles, in mud, or when it eases off; he falls
  // behind when it surges. Corn and clean jumps are already counted above.
  state.chase -= stage.chaseDrain * dt;
  if (inMud) state.chase -= RUN.mudChaseDrain * dt;
  if (input.right) state.chase = Math.min(RUN.maxChase, state.chase + 3.2 * dt);
  if (input.left) state.chase -= 4.5 * dt;

  // Stage changes and the two endings.
  const newStage = stageFor(distanceMeters(state));
  if (newStage !== state.stageIndex) {
    state.stageIndex = newStage;
    events |= EVENT_STAGE;
  }
  if (state.hearts <= 0 || state.chase <= RUN.caughtChase) {
    state.over = "caught";
    events |= EVENT_OVER;
  } else if (distanceMeters(state) >= RUN.goalMeters) {
    state.over = "escaped";
    events |= EVENT_OVER;
  }
  return events;
}
