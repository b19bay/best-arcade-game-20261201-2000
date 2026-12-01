// Input: keyboard + mouse, read in the same frame the game updates.
// Arrow keys / A,D move the crane; mouse move steers it too; R restarts
// instantly; Enter starts; P pauses. No key repeats, no lag: state is read
// directly from the event stream every frame.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    mouseX: null,
    mouseActive: false,
    restartPressed: false,
    startPressed: false,
    pausePressed: false,
  };

  function keyDown(e) {
    if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyR") state.restartPressed = true;
    if (e.code === "Enter" || e.code === "Space") state.startPressed = true;
    if (e.code === "KeyP") state.pausePressed = true;
  }
  function keyUp(e) {
    keys.delete(e.code);
  }
  function mouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    state.mouseX = (e.clientX - rect.left) * scale;
    state.mouseActive = true;
  }
  function mouseDown(e) {
    mouseMove(e);
    state.startPressed = true;
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  canvas.addEventListener("mousemove", mouseMove);
  canvas.addEventListener("mousedown", mouseDown);

  // Called once per frame: folds held keys into the frame's intent.
  state.poll = function poll() {
    state.left = keys.has("ArrowLeft") || keys.has("KeyA");
    state.right = keys.has("ArrowRight") || keys.has("KeyD");
  };
  // Called after the frame consumes the edge-triggered presses.
  state.consumeEdges = function consumeEdges() {
    state.restartPressed = false;
    state.startPressed = false;
    state.pausePressed = false;
  };
  return state;
}
