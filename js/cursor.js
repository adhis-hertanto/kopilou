// The custom cursor: a rounded square that trails the mouse, and becomes a name over a drink.
// Only for a mouse. Touch and pen never see it.

const cursor = document.querySelector('#cursor');
const box = cursor.firstElementChild, label = box.firstElementChild;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const TRAIL = 55;                     // ms it takes to close most of the gap to the mouse

const mouse = { x: 0, y: 0 }, at = { x: 0, y: 0 };
let visible = false, frameId = 0, before = 0;

function show(on) {
  visible = on;
  root.classList.toggle('mouse', on);
}

function follow(now) {
  const share = calm.matches ? 1 : 1 - Math.exp(-Math.max(0, Math.min(now - before, 50)) / TRAIL);
  before = now;
  at.x += (mouse.x - at.x) * share;
  at.y += (mouse.y - at.y) * share;
  const arrived = Math.hypot(mouse.x - at.x, mouse.y - at.y) < .1;
  if (arrived) Object.assign(at, mouse);
  cursor.style.transform = `translate3d(${at.x}px,${at.y}px,0)`;
  frameId = arrived ? 0 : requestAnimationFrame(follow);
}

function move(e) {
  if (e.pointerType !== 'mouse') return show(false);
  Object.assign(mouse, { x: e.clientX, y: e.clientY });
  if (!visible) Object.assign(at, mouse);                  // appears in place instead of flying in
  show(true);
  const control = e.target.closest?.('a,button');
  cursor.classList.toggle('control', !!control && !control.cell);
  if (!frameId) {
    before = performance.now();
    frameId = requestAnimationFrame(follow);
  }
}

// Turns the square into a label, or back again without a name.
export function setLabel(name) {
  cursor.classList.toggle('named', !!name);
  if (name) label.textContent = name;
  box.style.width = name ? `${label.offsetWidth}px` : '';
}

export function start() {
  addEventListener('pointermove', move);
  addEventListener('pointerdown', move);
  root.addEventListener('pointerleave', () => show(false));
}
