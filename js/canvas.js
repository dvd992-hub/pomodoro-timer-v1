/* =====================================================
   Pomodoro Timer — canvas.js
   Decorative animated tomatoes in the background (Canvas 2D)
   ===================================================== */

const tomatoCanvas = document.getElementById('tomato-canvas');
const tCtx = tomatoCanvas.getContext('2d');

/** @type {Array<{x:number, y:number, r:number, opacity:number, rot:number, speed:number}>} */
let tomatoes = [];
let lastFrameTime = 0;

/**
 * Random number in [a, b).
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function rnd(a, b) {
  return a + Math.random() * (b - a);
}

/**
 * Generates a set of tomatoes with random positions and sizes.
 * Called once on startup.
 */
function makeTomatoes() {
  tomatoes = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    tomatoes.push({
      x:       rnd(0, 1),
      y:       rnd(0, 1),
      r:       rnd(18, 42),
      opacity: rnd(0.06, 0.18),
      rot:     rnd(0, Math.PI * 2),
      speed:   rnd(0.00008, 0.00018) * (Math.random() < 0.5 ? 1 : -1),
    });
  }
}

/**
 * Draws a single stylized tomato (body + highlight + stem + leaves).
 * @param {number} x
 * @param {number} y
 * @param {number} r        - Body radius
 * @param {number} opacity
 * @param {number} rot      - Rotation in radians
 */
function drawTomato(x, y, r, opacity, rot) {
  tCtx.save();
  tCtx.translate(x, y);
  tCtx.rotate(rot);
  tCtx.globalAlpha = opacity;

  // Main body
  tCtx.beginPath();
  tCtx.arc(0, r * 0.05, r, 0, Math.PI * 2);
  tCtx.fillStyle = 'rgba(255,255,255,1)';
  tCtx.fill();

  // Highlight
  tCtx.beginPath();
  tCtx.arc(-r * 0.25, -r * 0.2, r * 0.28, 0, Math.PI * 2);
  tCtx.fillStyle = 'rgba(255,255,255,0.35)';
  tCtx.fill();

  // Stem
  tCtx.globalAlpha = opacity * 0.9;
  tCtx.strokeStyle = 'rgba(255,255,255,1)';
  tCtx.lineWidth = r * 0.13;
  tCtx.lineCap = 'round';
  tCtx.beginPath();
  tCtx.moveTo(0, -r);
  tCtx.bezierCurveTo(r * 0.1, -r * 1.4, r * 0.4, -r * 1.5, r * 0.3, -r * 1.7);
  tCtx.stroke();

  // Leaves (3 rotated ellipses)
  tCtx.globalAlpha = opacity * 0.85;
  tCtx.fillStyle = 'rgba(255,255,255,1)';
  for (let a = -1; a <= 1; a++) {
    tCtx.save();
    tCtx.rotate(a * 0.55);
    tCtx.beginPath();
    tCtx.ellipse(0, -r * 1.1, r * 0.18, r * 0.42, 0, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();
  }

  tCtx.restore();
}

/**
 * Animation loop: updates each tomato's rotation and redraws the canvas.
 * @param {DOMHighResTimeStamp} timestamp
 */
function animateTomatoes(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const dt = timestamp - lastFrameTime;
  lastFrameTime = timestamp;

  const W = tomatoCanvas.width;
  const H = tomatoCanvas.height;
  tCtx.clearRect(0, 0, W, H);

  for (const tomato of tomatoes) {
    tomato.rot += tomato.speed * dt;
    drawTomato(tomato.x * W, tomato.y * H, tomato.r, tomato.opacity, tomato.rot);
  }

  requestAnimationFrame(animateTomatoes);
}

/** Resizes the canvas to match the #bg container dimensions. */
function resizeCanvas() {
  const bg = document.getElementById('bg');
  tomatoCanvas.width  = bg.offsetWidth;
  tomatoCanvas.height = bg.offsetHeight;
}

// Init
makeTomatoes();
resizeCanvas();
requestAnimationFrame(animateTomatoes);
window.addEventListener('resize', resizeCanvas);
