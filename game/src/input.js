// Keyboard and touch input. Held keys give continuous state (run left or right, duck);
// one-shot presses (jump, confirm, pause) are queued as flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. The on-screen touch buttons
// in index.html write into the same state through the returned setters.

export function createInput() {
  const state = {
    left: false,
    right: false,
    duck: false,
    jumpQueued: false,
    confirmQueued: false,
    pauseQueued: false,
  };

  const down = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowDown: "duck",
    KeyS: "duck",
  };

  window.addEventListener("keydown", (event) => {
    if (down[event.code]) {
      state[down[event.code]] = true;
      event.preventDefault();
    } else if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") {
      if (!event.repeat) state.jumpQueued = true;
      event.preventDefault();
    } else if (event.code === "Enter") {
      if (!event.repeat) state.confirmQueued = true;
    } else if (event.code === "KeyP" || event.code === "Escape") {
      if (!event.repeat) state.pauseQueued = true;
    }
  });
  window.addEventListener("keyup", (event) => {
    if (down[event.code]) state[down[event.code]] = false;
  });
  window.addEventListener("pointerdown", () => {
    state.confirmQueued = true;
  });

  return {
    state,
    /** Take the queued jump press, if one is waiting. */
    takeJump() {
      const was = state.jumpQueued;
      state.jumpQueued = false;
      return was;
    },
    /** Take the queued confirm press (Enter, click or tap), if one is waiting. */
    takeConfirm() {
      const was = state.confirmQueued;
      state.confirmQueued = false;
      return was;
    },
    /** Take the queued pause press, if one is waiting. */
    takePause() {
      const was = state.pauseQueued;
      state.pauseQueued = false;
      return was;
    },
    /** Touch buttons: hold-to-duck and hold-to-run, and a tap for jump or confirm. */
    setHeld(name, held) {
      if (name in state) state[name] = held;
    },
    pressJump() {
      state.jumpQueued = true;
      state.confirmQueued = true;
    },
  };
}
