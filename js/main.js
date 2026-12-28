// Loads the data, then starts each part and wires up the dock.
import * as cursor from './cursor.js';
import * as floor from './floor.js';
import * as input from './input.js';
import * as menu from './menu.js';
import * as router from './router.js';
import { soften } from './scroll.js';
import { isMeasured, useMeasures } from './images.js';

const $ = s => document.querySelector(s);
const filter = $('#filter'), filters = $('#filters');

const read = async path => {
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.json();
};

function showFilters(open) {
  filters.hidden = !open;
  filter.setAttribute('aria-expanded', open);
}

function choose(group) {
  floor.setFilter(group);
  filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
  filter.classList.toggle('active', !!group);
  filter.querySelector('span').textContent = group || 'filter';
}

function startDock(groups) {
  filters.append(...['', ...groups].map(group => {
    const button = document.createElement('button');
    button.dataset.group = group;
    button.textContent = group || 'All';
    button.addEventListener('click', () => {
      choose(group);
      showFilters(false);
      filter.focus({ preventScroll: true });
    });
    return button;
  }));
  filter.addEventListener('click', () => showFilters(filters.hidden));
  addEventListener('pointerdown', e => { if (!e.target.closest('#filter,#filters')) showFilters(false); });
  $('#picker').addEventListener('focusout', e => {
    if (e.relatedTarget && !$('#picker').contains(e.relatedTarget)) showFilters(false);
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || filters.hidden || router.isOpen()) return;
    showFilters(false);
    filter.focus();
  });
  for (const id of ['#list', '#dlist']) $(id).addEventListener('click', () => router.open('menu'));
  const home = () => { floor.goToStart(); choose(''); };
  $('#logo').addEventListener('click', home);
  $('#dlogo').addEventListener('click', () => { home(); router.close(); });
}

function startZoom() {
  const buttons = [[$('#out'), -1], [$('#in'), 1]];
  const update = () => buttons.forEach(([button, by]) => button.setAttribute('aria-disabled', !floor.canZoom(by)));
  buttons.forEach(([button, by]) => button.addEventListener('click', () => { floor.zoomBy(by); update(); }));
  update();
}

try {
  const [all, cups, site] = await Promise.all([
    read('data/drinks.json'),
    read('data/cups.json'),
    read('data/site.json').catch(() => ({})),
  ]);
  useMeasures(cups);
  const drinks = all.filter(d => isMeasured(d) || console.warn('Not in data/cups.json, run scripts/update-data.py:', d.id));
  const groups = [...new Set(drinks.map(d => d.group))];

  cursor.start();
  soften($('#scroll'), $('#detail'));
  soften($('#detail'));                                    // on small screens the whole page scrolls
  soften($('#menu'));
  startDock(groups);
  startZoom();
  menu.start(drinks, groups, site, router.open);
  floor.start(drinks, router.open);
  choose('');
  router.start(drinks);               // in the same tick, so a shared drink link asks for its picture before the floor does
  input.start();
} catch (error) {
  console.error(error);
  $('#load').textContent = 'The menu could not be loaded. Refresh to try again.';
}
