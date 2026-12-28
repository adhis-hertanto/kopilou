// The page for one drink. The cup flies out of the floor to one half, then a panel with the text slides in on the other.
import { clear, refill } from './floor.js';
import { scrolls } from './scroll.js';
import { density, load, paint, shape } from './images.js';

const $ = s => document.querySelector(s);
const page = $('#detail'), panel = $('#panel'), scroll = $('#scroll'), stage = $('#stage'), note = $('#info .note');

const calm = matchMedia('(prefers-reduced-motion:reduce)');

let current = null, picture = null, hero = null, run = 0;
let cards = [];                       // { drink, box, picture }

const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

function fact([label, value]) {
  const row = make('div');
  row.append(make('dt', label), make('dd', value));
  return row;
}

function facts(drink) {
  const list = [['Category', drink.group]];
  if (drink.madeWith) list.push(['Made with', drink.madeWith]);
  if (drink.served) list.push(['Served', drink.served]);
  if (drink.extras?.length) list.push(['Extras', drink.extras.join(', ')]);
  return list.map(fact);
}

const EXPAND = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 10l7-7M15 3h6v6M10 14l-7 7M3 15v6h6"/></svg>';

function showRelated(drink, related) {
  $('#related').hidden = !related.length;
  $('#related h3').textContent = `More from ${drink.group}`;
  cards = related.map(d => {
    const box = make('span', '', 'card');
    box.innerHTML = EXPAND;
    return { drink: d, box, picture: null };
  });
  $('#related ul').replaceChildren(...cards.map(({ drink: d, box }) => {
    const li = make('li'), a = make('a');
    a.href = `#${d.id}`;
    a.append(box, d.name);
    li.append(a);
    nearView.observe(box);
    return li;
  }));
}

// Card pictures load just before they scroll into view.
let nearView = null;
const watch = root => new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  nearView.unobserve(target);
  const card = cards.find(c => c.box === target);
  if (card) load(card.drink).then(loaded => { card.picture = loaded; drawCard(card); }, () => {});
}), { root, rootMargin: '300px' });

/* ---------- Motion ---------- */
const OUT = 'cubic-bezier(.2,.8,.2,1)', FLY = 'cubic-bezier(.7,0,.2,1)', NONE = 'scale(0)';
let playing = [];

// Resolves when the animation is over, or at once with reduced motion.
function play(el, frames, options) {
  if (calm.matches) return Promise.resolve();
  const animation = el.animate(frames, { easing: OUT, fill: 'backwards', ...options });
  playing.push(animation);
  return animation.finished.catch(() => {});
}

function stop() {
  playing.forEach(animation => animation.cancel());
  playing = [];
}

// The transform that puts the large cup exactly over a cup on the floor.
function over({ x, y, height }) {
  const box = stage.getBoundingClientRect();
  return `translate(${x - box.x - hero.x}px,${y - box.y - hero.y}px) scale(${height / hero.size})`;
}

// Where the panel waits: off the right edge, or below the cup on small screens.
const aside = () => scrolls(page) ? { opacity: 0, transform: 'translateY(50vh)' } : { opacity: 1, transform: 'translateX(100%)' };

function rise(delay) {
  const lines = [$('#dname'), $('#info .about'), note, $('#facts'), $('#related')];
  lines.forEach((el, i) => play(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: delay + i * 80 }));
}

/* ---------- Opening, changing and closing ---------- */
function write(drink, related) {
  page.style.setProperty('--tint', drink.tint);
  $('#dname').textContent = drink.name;
  $('#info .about').textContent = drink.description || '';
  note.replaceChildren(...(drink.badge ? [make('span', drink.badge, 'badge')] : []));
  $('#facts dl').replaceChildren(...facts(drink));
  nearView?.disconnect();
  nearView = watch(scrolls(scroll) ? scroll : page);      // the panel scrolls, or on phones the whole page
  showRelated(drink, related);
  scroll.scrollTop = page.scrollTop = 0;
}

// `swap` is true when another drink's page was already open.
export async function show(drink, related, neighbours, swap) {
  const id = ++run;
  stop();
  const old = swap && hero?.at;
  const from = swap ? null : clear(drink);
  current = drink;
  picture = hero = null;
  write(drink, related);

  if (old) {
    old.className = 'leaving';
    play(old, [{ transform: 'none' }, { transform: NONE }], { duration: 300, easing: FLY, fill: 'forwards' }).then(() => old.remove());
  } else stage.replaceChildren();
  if (!swap) {
    const wait = from ? 850 : 350;
    play(panel, [aside(), { opacity: 1, transform: 'none' }], { duration: 750, delay: wait });
    play($('#step'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: wait });
    rise(wait + 300);
  } else rise(80);

  try {
    const loaded = await load(drink);
    if (id !== run) return;
    picture = loaded;
    drawStage();
    if (from) play(hero.at, [{ transform: over(from) }, { transform: 'none' }], { duration: 850, delay: 220, easing: FLY });
    else play(hero.at, [{ transform: NONE }, { transform: 'none' }], { duration: 650, delay: swap ? 180 : 250 });
    neighbours.forEach(d => load(d).catch(() => {}));      // ready for previous and next
  } catch {
    console.warn('No picture for', drink.id);
  }
}

// The panel goes, the cup flies back to its place and the others grow around it.
// Resolves to the button of that cup, or to undefined when something else was opened meanwhile.
export async function close() {
  const id = ++run, at = hero?.at;
  const now = at && getComputedStyle(at).transform, seen = getComputedStyle($('#step')).opacity;
  const { opacity, transform } = getComputedStyle(panel);
  stop();
  const gone = { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' };
  play(panel, [{ opacity, transform }, aside()], gone);
  play($('#step'), [{ opacity: seen }, { opacity: 0 }], gone);
  const landing = refill(current);
  if (at) await play(at, [{ transform: now }, { transform: landing ? over(landing.to) : NONE }], { duration: 800, delay: 60, easing: FLY, fill: 'both' });
  if (id !== run) return undefined;
  return landing?.done() || null;
}

// Empties the page once it is hidden.
export function leave() {
  run++;
  stop();
  stage.replaceChildren();
  current = picture = hero = null;
}

// Puts a cup in el, standing on a point given as a share of the box.
function stand(el, drink, loaded, size, x, y) {
  el.querySelector('.stand')?.remove();
  const at = make('span', '', 'stand');
  at.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
  paint(at, drink, loaded, size, density());
  el.prepend(at);
  return { at, size, x, y };
}

function drawStage() {
  const W = stage.clientWidth, H = stage.clientHeight, p = shape(current);
  // As large as the panel allows, with the whole cup in the picture.
  const size = Math.min(W * .86 * p.unit / p.w, H * .9 * p.unit / p.h) * (current.size || 1);
  hero = stand(stage, current, picture, size, W * .49, H * .5 + size * p.h / p.unit / 2);
}

function drawCard({ box, drink, picture: loaded }) {
  const W = box.clientWidth;
  stand(box, drink, loaded, W * .72, W * .47, W * .87);
}

addEventListener('resize', () => {
  if (page.hidden || !current) return;
  if (picture) drawStage();
  cards.filter(c => c.picture).forEach(drawCard);
});
