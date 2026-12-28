// The page for one drink.
import { density, load, paint, shape } from './images.js';

const $ = s => document.querySelector(s);
const page = $('#detail'), stage = $('#stage'), rows = $('#info ul'), note = $('#info .note');

let current = null, picture = null;

function row([label, value]) {
  const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
  a.textContent = label;
  b.textContent = value;
  li.append(a, b);
  return li;
}

export async function show(drink, neighbours) {
  current = drink;
  picture = null;
  stage.replaceChildren();
  page.style.setProperty('--tint', drink.tint);
  $('#info .grp').textContent = drink.group;
  $('#dname').textContent = drink.name;

  note.replaceChildren();
  if (drink.badge) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = drink.badge;
    note.append(badge);
  }

  const facts = [];
  if (drink.madeWith) facts.push(['Made with', drink.madeWith]);
  if (drink.served) facts.push(['Served', drink.served]);
  (drink.extras || []).forEach((extra, i) => facts.push([i ? '' : 'Extras', extra]));
  rows.replaceChildren(...facts.map(row));
  rows.hidden = !facts.length;
  page.scrollTop = 0;

  try {
    const loaded = await load(drink);
    if (current !== drink) return;
    picture = loaded;
    draw();
    neighbours.forEach(d => load(d).catch(() => {}));      // ready for previous and next
  } catch {
    console.warn('No picture for', drink.id);
  }
}

function draw() {
  if (!picture || page.hidden) return;
  const W = stage.clientWidth, H = stage.clientHeight, p = shape(current);
  const size = Math.min(H * .9 * p.unit / p.h, W * .8 * p.unit / p.w) * (current.size || 1);
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;left:${W * .46}px;top:${H * .5 + size * p.h / p.unit / 2}px`;
  paint(el, current, picture, size, density());
  stage.replaceChildren(el);
}
addEventListener('resize', draw);
