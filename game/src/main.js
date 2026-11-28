// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over (caught, or escaped through the
// freedom gate). Small WebAudio bleeps — a jump whoosh, a corn ding, a thud, and a sting or a
// jingle at the end — are made here from the world's event flags.
//
// ?seed=N fixes the obstacle pattern. ?shot=start|play|end (with &seed=N) stages that scene
// once instead of playing, for the maker's screenshots, and sets window.__shotReady.

import { FIELD, STEP } from "./config.js";
import { createInput } from "./input.js";
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, render } from "./render.js";
import { stageShot } from "./shots.js";
import { EVENT_CORN, EVENT_HIT, EVENT_JUMP, EVENT_OVER, EVENT_STAGE, createWorld, score, stepWorld } from "./world.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? (Date.now() % 100000)) | 0;
const world = createWorld(seed);
const input = createInput();

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(localStorage.getItem("gobble-run-best") ?? 0) | 0;
} catch {
  best = 0;
}

// --- sound: a tiny synth, created on the first user gesture -------------------------------
let audio = null;
function ensureAudio() {
  if (audio === null) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio = null;
    }
  }
  if (audio && audio.state === "suspended") audio.resume();
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!audio) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds);
}

function playEvents(events) {
  if (events & EVENT_JUMP) tone(280, 560, 0.14, "square", 0.05);
  if (events & EVENT_CORN) tone(880, 1320, 0.12, "sine", 0.09);
  if (events & EVENT_STAGE) {
    tone(520, 520, 0.1, "triangle", 0.08);
    tone(780, 780, 0.14, "triangle", 0.08, 0.1);
  }
  if (events & EVENT_HIT) tone(160, 60, 0.25, "sawtooth", 0.12);
  if (events & EVENT_OVER) {
    if (world.state.over === "escaped") {
      tone(523, 523, 0.12, "triangle", 0.1);
      tone(659, 659, 0.12, "triangle", 0.1, 0.12);
      tone(784, 784, 0.12, "triangle", 0.1, 0.24);
      tone(1046, 1046, 0.3, "triangle", 0.1, 0.36);
    } else {
      tone(392, 392, 0.16, "triangle", 0.1);
      tone(330, 330, 0.16, "triangle", 0.1, 0.16);
      tone(262, 196, 0.4, "triangle", 0.1, 0.32);
    }
  }
}

// --- touch buttons -------------------------------------------------------------------------
for (const button of document.querySelectorAll("[data-hold]")) {
  const name = button.getAttribute("data-hold");
  const on = (event) => {
    event.preventDefault();
    ensureAudio();
    input.setHeld(name, true);
  };
  const off = () => input.setHeld(name, false);
  button.addEventListener("pointerdown", on);
  button.addEventListener("pointerup", off);
  button.addEventListener("pointerleave", off);
  button.addEventListener("pointercancel", off);
}
for (const button of document.querySelectorAll("[data-tap='jump']")) {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    ensureAudio();
    input.pressJump();
  });
}

// --- screens and the loop ------------------------------------------------------------------
function startRun() {
  world.reset((Math.random() * 100000) | 0);
  screen = SCREEN_PLAY;
}

function finishRunIfOver(events) {
  if (events & EVENT_OVER) {
    screen = SCREEN_OVER;
    const finalScore = score(world.state);
    if (finalScore > best) {
      best = finalScore;
      try {
        localStorage.setItem("gobble-run-best", String(best));
      } catch {
        // A private window may refuse storage; the best score then lasts the session.
      }
    }
  }
}

const shot = params.get("shot");
if (shot) {
  const staged = stageShot(shot, world);
  best = Math.max(best, staged.best);
  render(ctx, world.state, staged.screen, best);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    let jumped = false;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (input.state.confirmQueued || input.state.jumpQueued) ensureAudio();
      if (screen === SCREEN_TITLE) {
        stepWorld(world, STEP, { left: false, right: false, duck: false, jump: false });
        if (input.takeConfirm() || input.takeJump()) startRun();
      } else if (screen === SCREEN_PLAY) {
        if (input.takePause()) {
          screen = SCREEN_PAUSED;
          break;
        }
        const events = stepWorld(world, STEP, {
          left: input.state.left,
          right: input.state.right,
          duck: input.state.duck,
          jump: !jumped && input.takeJump(),
        });
        jumped = true;
        playEvents(events);
        finishRunIfOver(events);
        if (screen !== SCREEN_PLAY) break;
      } else if (screen === SCREEN_PAUSED) {
        if (input.takePause() || input.takeConfirm()) screen = SCREEN_PLAY;
      } else if (screen === SCREEN_OVER) {
        if (input.takeConfirm() || input.takeJump()) startRun();
      }
    }
    render(ctx, world.state, screen, best);
    window.__shotReady = true;
  };
  requestAnimationFrame(frame);
}

export { FIELD };
