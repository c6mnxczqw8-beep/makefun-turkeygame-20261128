// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh world for a fixed number of steps, steered by a simple autopilot (jump what must be
// jumped, duck what must be ducked, surge when the farmer gets close), so the frame is what a
// short game really looks like and the same seed always gives the same frame. The end scene's
// pilot never jumps or ducks at all, so the farmer catches it, as he catches a careless player.

import { STEP } from "./config.js";
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from "./render.js";
import { EVENT_OVER, score, stepWorld } from "./world.js";

const START_SECONDS = 3.5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 120;

/** The input a careful player would give this step: read the nearest obstacle and answer it. */
function autopilotInput(state) {
  const turkey = state.turkey;
  const input = { left: false, right: state.chase < 42, duck: false, jump: false };
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.kind === "mud") continue;
    if (obstacle.x + obstacle.width < turkey.x - 80) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  if (nearest) {
    const gap = nearest.x - turkey.x;
    if (nearest.kind === "branch") {
      input.duck = nearest.x < turkey.x + 140 && nearest.x + nearest.width > turkey.x - 80;
    } else if (gap < 160 && gap > 45) {
      // Jump so the turkey is at full height while the obstacle passes under it: with this
      // game's jump, the high window runs from about 0.07 s to 0.88 s after take-off and an
      // obstacle needs about half a second to cross the turkey, so it must be met roughly
      // 55–165 px ahead — and a flap (the second jump) saves a landing that would come
      // down on the next obstacle.
      if (turkey.lift === 0) input.jump = true;
      else if (turkey.jumps === 1 && turkey.vy > 0 && turkey.lift < 120) input.jump = true;
    }
  }
  return input;
}

/** The input of a player who never looks up: no jumps, no ducks, and a tendency to dawdle. */
function carelessInput(state) {
  return { left: state.time % 3 < 1.5, right: false, duck: false, jump: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== "play" && name !== "end") {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepWorld(world, STEP, { left: false, right: false, duck: false, jump: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === "play") {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      if (stepWorld(world, STEP, autopilotInput(state)) & EVENT_OVER) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: score(state) };
  }
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    if (stepWorld(world, STEP, carelessInput(state)) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: score(state) };
}
