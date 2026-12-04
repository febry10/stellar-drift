// input.js — keyboard and mouse state, plus click-to-set-a-nav-target.
export function createInput(canvas) {
  const input = {
    thrust: false,
    brake: false,
    left: false,
    right: false,
    scanPressed: false,
    surveyPressed: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    startPressed: false,
    // Mouse position in screen pixels; navTarget in world coordinates.
    mouseX: 0,
    mouseY: 0,
    navTarget: null,
    navClicked: false,
  };

  const keyMap = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyS: 'brake', ArrowDown: 'brake',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (keyMap[event.code] !== undefined) {
      input[keyMap[event.code]] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyE' && !event.repeat) input.scanPressed = true;
    if (event.code === 'KeyF' && !event.repeat) input.surveyPressed = true;
    if (event.code === 'KeyP' && !event.repeat) input.pausePressed = true;
    if (event.code === 'KeyM' && !event.repeat) input.mutePressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) input.startPressed = true;
  });

  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code] !== undefined) input[keyMap[event.code]] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });

  canvas.addEventListener('click', () => {
    input.navClicked = true;
  });

  window.addEventListener('blur', () => {
    input.thrust = false;
    input.brake = false;
    input.left = false;
    input.right = false;
  });

  return input;
}

/** Clear the one-shot edge-triggered flags after the game has read them. */
export function clearEdgeFlags(input) {
  input.scanPressed = false;
  input.surveyPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.restartPressed = false;
  input.startPressed = false;
  input.navClicked = false;
}
