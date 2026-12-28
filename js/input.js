// Moving around the floor: drag, wheel or trackpad, and arrow keys. Pinching does not zoom.
import { camera, pointer, still, wake } from './floor.js';
import { isOpen } from './router.js';
import { SPEED, lines } from './scroll.js';

const floor = document.querySelector('#floor');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const DRAG = 6;                       // px the pointer travels before a press becomes a drag
const REST = 80;                      // ms without movement before release that means no momentum
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const touches = new Map();
let last = null;                      // { x, y, startX, startY, time, moved }

const begin = (x, y, time) => { last = { x, y, startX: x, startY: y, time, moved: time }; };

function press(e) {
  if (e.button) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  still();
  pointer.held = true;
  pointer.moved = touches.size > 1;
  begin(e.clientX, e.clientY, e.timeStamp);
}

function move(e) {
  Object.assign(pointer, { x: e.clientX, y: e.clientY, over: e.pointerType === 'mouse' && !isOpen() });
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size > 1) return;
    if (!pointer.moved && Math.hypot(e.clientX - last.startX, e.clientY - last.startY) > DRAG) {
      pointer.moved = true;
      floor.classList.add('drag');
    }
    if (pointer.moved) {
      const dx = (last.x - e.clientX) / camera.scale, dy = (last.y - e.clientY) / camera.scale;
      camera.x += dx;
      camera.y += dy;
      if (calm.matches) still();
      else {
        const beats = Math.max(e.timeStamp - last.moved, 4) * 60 / 1000;
        camera.vx = camera.vx * .5 + dx / beats * .5;
        camera.vy = camera.vy * .5 + dy / beats * .5;
      }
      last.time = e.timeStamp;
    }
    last.moved = e.timeStamp;
    last.x = e.clientX;
    last.y = e.clientY;
  }
  wake();
}

function release(e) {
  if (!touches.delete(e.pointerId)) return;
  if (touches.size) {
    const [left] = touches.values();
    return begin(left.x, left.y, e.timeStamp);
  }
  if (e.timeStamp - last.time > REST) still();
  pointer.held = false;
  floor.classList.remove('drag');
  wake();
}

function wheel(e) {
  e.preventDefault();
  if (e.ctrlKey) return;              // a pinch on a trackpad, which would be a zoom
  const unit = lines(e) * SPEED / camera.scale, sideways = e.shiftKey && !e.deltaX;
  camera.vx = camera.vy = 0;
  camera.restX += (sideways ? e.deltaY : e.deltaX) * unit;
  camera.restY += (sideways ? 0 : e.deltaY) * unit;
  wake();
}

function key(e) {
  if (isOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
  // Leaves the endless row of cups without having to tab through it.
  if (e.key === 'Escape' && floor.contains(document.activeElement)) return document.querySelector('#logo').focus();
  const arrow = ARROWS[e.key];
  if (!arrow) return;
  e.preventDefault();
  if (calm.matches) {
    camera.x += arrow[0] * 90;
    camera.y += arrow[1] * 90;
  } else {
    camera.vx += arrow[0] * 9;
    camera.vy += arrow[1] * 9;
  }
  wake();
}

export function start() {
  floor.addEventListener('pointerdown', press);
  addEventListener('pointermove', move);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  document.documentElement.addEventListener('pointerleave', () => { pointer.over = false; wake(); });
  floor.addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', key);
}
