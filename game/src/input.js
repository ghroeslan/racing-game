// Keyboard driving plus mouse clicks for the start and restart buttons.

export function createInput(canvas, logicalWidth, logicalHeight) {
  const keys = new Set();
  const input = {
    click: null,
    startPressed: false,
    mutePressed: false,
    controls() {
      const left = keys.has("ArrowLeft") || keys.has("KeyA");
      const right = keys.has("ArrowRight") || keys.has("KeyD");
      return {
        throttle: keys.has("ArrowUp") || keys.has("KeyW"),
        brake: keys.has("ArrowDown") || keys.has("KeyS"),
        steering: (right ? 1 : 0) - (left ? 1 : 0),
        handbrake: keys.has("Space"),
      };
    },
    takeClick() {
      const click = input.click;
      input.click = null;
      return click;
    },
    takeStartPressed() {
      const pressed = input.startPressed;
      input.startPressed = false;
      return pressed;
    },
    takeMutePressed() {
      const pressed = input.mutePressed;
      input.mutePressed = false;
      return pressed;
    },
  };

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === "Enter" && !event.repeat) input.startPressed = true;
    if (event.code === "KeyM" && !event.repeat) input.mutePressed = true;
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * logicalWidth / rect.width,
      y: (event.clientY - rect.top) * logicalHeight / rect.height,
    };
  });
  return input;
}

export function pointInButton(point, button) {
  return Boolean(point) &&
    point.x >= button.x && point.x <= button.x + button.w &&
    point.y >= button.y && point.y <= button.y + button.h;
}
