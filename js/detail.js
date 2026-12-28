// The page for one drink: the cup, a close-up, facts and related drinks.
import { scrolls } from './scroll.js';
import { density, load, paint, paintCloseup, shape } from './images.js';

const $ = s => document.querySelector(s);
const page = $('#detail'), scroll = $('#scroll'), stage = $('#stage'), closeup = $('#closeup'), note = $('#info .note');

let current = null, picture = null;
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

export async function show(drink, related, neighbours) {
  current = drink;
  picture = null;
  stage.replaceChildren();
  closeup.replaceChildren();
  write(drink, related);

  try {
    const loaded = await load(drink);
    if (current !== drink) return;
    picture = loaded;
    drawStage();
    neighbours.forEach(d => load(d).catch(() => {}));      // ready for previous and next
  } catch {
    console.warn('No picture for', drink.id);
  }
}

// Empties the page once it is hidden.
export function leave() {
  stage.replaceChildren();
  closeup.replaceChildren();
  current = picture = null;
}

// Puts a cup in el, standing on a point given as a share of the box.
function stand(el, drink, loaded, size, x, y) {
  el.querySelector('.stand')?.remove();
  const at = make('span', '', 'stand');
  at.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
  paint(at, drink, loaded, size, density());
  el.prepend(at);
}

function drawStage() {
  paintCloseup(closeup, current, picture, density());
  const W = stage.clientWidth, H = stage.clientHeight, p = shape(current);
  // As large as the panel allows, with the whole cup in the picture.
  const size = Math.min(W * .86 * p.unit / p.w, H * .9 * p.unit / p.h) * (current.size || 1);
  stand(stage, current, picture, size, W * .49, H * .5 + size * p.h / p.unit / 2);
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
