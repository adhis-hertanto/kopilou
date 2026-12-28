// The endless floor. Only the cups in view exist in the page.
import { density, load, paint, place } from './images.js';

const CUP = 250;                      // cup height on the floor, before the camera scale
const COL = 250, ROW = 400;           // distance between cups
const LOADS = 6;                      // pictures fetched at the same time
const TRIES = 2;                      // attempts per picture before showing only its name

const floor = document.querySelector('#floor');
const cursor = document.querySelector('#cursor');
const notice = document.querySelector('#load');

export const camera = { x: 0, y: -60, vx: 0, vy: 0, scale: 1 };
export const pointer = { x: -1, y: -1, over: false, held: false, moved: false };

let drinks = [], mixed = [], shown = [], step = 1, pick = () => {};
let hover = null, frameId = 0;
const cells = new Map();              // "column,row" to { el, drink, x, y, dressed }

const mod = (a, n) => ((a % n) + n) % n;
const hash = (a, b) => {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Spreads the groups through the list, so neighbours on the floor differ.
function mix(list) {
  const groups = new Map();
  list.forEach(d => groups.set(d.group, [...(groups.get(d.group) || []), d]));
  const spread = [];
  groups.forEach(group => group.forEach((d, i) => spread.push([(i + .5) / group.length, d])));
  return spread.sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
}

export function start(list, onPick) {
  drinks = list;
  mixed = mix(list);
  pick = onPick;
  addEventListener('resize', fit);
  fit();
  setFilter('');
}

export function setFilter(group) {
  shown = group ? drinks.filter(d => d.group === group) : mixed;
  step = shown.length > 20 ? 13 : shown.length < 7 ? 2 : 3;
  cells.forEach(cell => cell.el.remove());
  cells.clear();
  failures.clear();
  setHover(null);
  wake();
}

export function goToStart() {
  Object.assign(camera, { x: 0, y: -60, vx: 0, vy: 0 });
  wake();
}

// The drinks to step through with previous and next.
export const sequence = drink => shown.includes(drink) ? shown : drinks;

// How far back the camera stands. This is the only scale there is.
function fit() {
  camera.scale = innerWidth < 700 ? .55 : .77;
  floor.style.setProperty('--z', camera.scale);
  wake();
}

/* ---------- Cups ---------- */
const spot = (c, r) => ({
  x: c * COL + (hash(c, r) - .5) * 46,
  y: (r + (mod(c, 2) ? .5 : 0)) * ROW + (hash(r + 71, c) - .5) * 54,
});

function addCell(c, r, key) {
  const drink = shown[mod(r + c * step, shown.length)], at = spot(c, r), box = place(drink, CUP);
  const el = document.createElement('div'), button = document.createElement('button'), tag = document.createElement('span');
  el.className = 'cup';
  button.setAttribute('aria-label', drink.name);
  button.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  tag.className = 'tag';
  tag.textContent = drink.name;
  el.append(button, tag);

  const cell = { el, drink, ...at, dressed: false };
  button.cell = cell;
  // A drag never counts as a click. Keyboard clicks have no detail, and always count.
  button.addEventListener('click', e => { if (!pointer.moved || !e.detail) pick(drink.id); });
  button.addEventListener('focus', () => {
    if (!button.matches(':focus-visible')) return;
    Object.assign(camera, { x: at.x, y: at.y - CUP / 2, vx: 0, vy: 0 });
    wake();
  });
  cells.set(key, cell);
  floor.append(el);
  if (loaded.has(drink)) dress(cell);
}

function removeCell(cell, key) {
  if (hover === cell) setHover(null);
  const focused = cell.el.contains(document.activeElement);
  cell.el.remove();
  cells.delete(key);
  if (focused) floor.focus({ preventScroll: true });
}

function draw() {
  const W = innerWidth, H = innerHeight, z = camera.scale, hw = W / 2 / z, hh = H / 2 / z, keep = new Set();
  const c0 = Math.floor((camera.x - hw) / COL) - 1, c1 = Math.ceil((camera.x + hw) / COL) + 1;
  const r0 = Math.floor((camera.y - hh) / ROW) - 1, r1 = Math.ceil((camera.y + hh) / ROW) + 1;
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
    const key = `${c},${r}`;
    keep.add(key);
    if (!cells.has(key)) addCell(c, r, key);
    const o = cells.get(key);
    o.el.style.transform = `translate3d(${W / 2 + (o.x - camera.x) * z}px,${H / 2 + (o.y - camera.y) * z}px,0) scale(${z})`;
    o.el.style.zIndex = Math.round(o.y - r0 * ROW + ROW * 2);
  }
  cells.forEach((cell, key) => { if (!keep.has(key)) removeCell(cell, key); });
}

/* ---------- Pictures: fetched as cups come into view, nearest to the middle first ---------- */
const loaded = new Map();             // drink to its picture and shadow
const busy = new Set();
const failures = new Map();

function dress(cell) {
  if (cell.dressed) return;
  cell.dressed = true;
  paint(cell.el, cell.drink, loaded.get(cell.drink), CUP, density() * (innerWidth < 700 ? 1 : 1.15));
}

function nearest() {
  let best = null, least = Infinity;
  for (const { drink, dressed, x, y } of cells.values()) {
    if (dressed || busy.has(drink) || (failures.get(drink) || 0) >= TRIES) continue;
    const distance = Math.hypot(x - camera.x, y - CUP / 2 - camera.y);
    if (distance < least) { least = distance; best = drink; }
  }
  return best;
}

function feed() {
  while (busy.size < LOADS) {
    const drink = nearest();
    if (!drink) break;
    busy.add(drink);
    load(drink).then(picture => {
      loaded.set(drink, picture);
      notice.hidden = true;
      cells.forEach(cell => {
        if (cell.drink !== drink) return;
        cell.el.classList.add('arrived');
        dress(cell);
      });
    }, () => {
      failures.set(drink, (failures.get(drink) || 0) + 1);
      if (failures.get(drink) < TRIES) return;
      console.warn('No picture for', drink.id);
      cells.forEach(cell => { if (cell.drink === drink) cell.el.classList.add('missing'); });
    }).then(() => {
      busy.delete(drink);
      feed();
      if (!busy.size && !loaded.size) notice.textContent = 'The drink pictures could not be loaded. Refresh to try again.';
    });
  }
}

/* ---------- Hover ---------- */
export function setHover(cell) {
  if (cell === hover) return;
  hover?.el.classList.remove('on');
  hover = cell;
  if (cell) {
    cell.el.classList.add('on');
    cursor.firstElementChild.textContent = cell.drink.name;
  }
  cursor.classList.toggle('show', !!cell);
}

function aim() {                      // also runs while the floor slides under a still mouse
  cursor.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
  if (!pointer.over || pointer.held && pointer.moved) return setHover(null);
  setHover(document.elementFromPoint(pointer.x, pointer.y)?.cell || null);
}

/* ---------- Movement ---------- */
function frame() {
  frameId = 0;
  if (!shown.length) return;
  if (!pointer.held) {
    camera.x += camera.vx;
    camera.y += camera.vy;
    camera.vx *= .94;
    camera.vy *= .94;
  }
  draw();
  feed();
  aim();
  if (!pointer.held && Math.abs(camera.vx) + Math.abs(camera.vy) > .05) wake();
}
export function wake() { if (!frameId) frameId = requestAnimationFrame(frame); }
