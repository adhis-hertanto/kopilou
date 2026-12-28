// The address decides what is open: #menu, #<drink id>, or nothing for the floor.
// Also looks after focus and keys while a dialog is open.
import { pointer, quietly, sequence, setHover, still, wake } from './floor.js';
import * as detail from './detail.js';

const $ = s => document.querySelector(s);
const pages = { detail: $('#detail'), menu: $('#menu') };
const behind = ['#floor', '#logo', '#dock', '#view'].map($);
const title = document.title;

let drinks = [], returnTo = null;
let view = '', current = null;        // '', 'menu' or a drink, and that drink

export const isOpen = () => !!view;

const go = hash => { if (location.hash.slice(1) === hash) route(); else location.hash = hash; };

export function open(hash) {
  if (!isOpen()) returnTo = document.activeElement;
  go(hash);
}

export const close = () => go('');

function turn(by) {
  const list = sequence(current), n = list.length;
  go(list[(list.indexOf(current) + by + n) % n].id);
}

function route() {
  const hash = location.hash.slice(1), next = drinks.find(d => d.id === hash) || (hash === 'menu' ? hash : '');
  if (next === view) return;
  view = next;
  current = hash === 'menu' ? null : next || null;
  document.title = current ? `${current.name} | Kopilou` : view ? 'Menu | Kopilou' : title;
  setHover(null);
  pointer.over = false;

  if (!view) return finish();
  still();
  behind.forEach(el => { el.inert = true; });
  pages.menu.hidden = !!current;
  pages.detail.hidden = !current;
  document.documentElement.classList.toggle('viewing', !!current);
  if (current) {
    const list = sequence(current), i = list.indexOf(current), n = list.length;
    const related = drinks.filter(d => d.group === current.group && d !== current);
    detail.show(current, related, [list[(i + 1) % n], list[(i - 1 + n) % n]]);
  } else detail.leave();
  const page = current ? pages.detail : pages.menu;
  if (!page.contains(document.activeElement)) page.querySelector('.close').focus({ preventScroll: true });
}

// Back on the floor.
function finish() {
  pages.menu.hidden = pages.detail.hidden = true;
  document.documentElement.classList.remove('viewing');
  detail.leave();
  behind.forEach(el => { el.inert = false; });
  quietly(returnTo?.isConnected && returnTo !== document.body ? returnTo : $('#list'));
  returnTo = null;
  wake();
}

function key(e) {
  if (!view) return;
  if (e.key === 'Escape') return close();
  if (current && !e.altKey && !e.ctrlKey && !e.metaKey) {
    if (e.key === 'ArrowLeft') return turn(-1);
    if (e.key === 'ArrowRight') return turn(1);
  }
  if (e.key !== 'Tab') return;
  const stops = [...(current ? pages.detail : pages.menu).querySelectorAll('button,a[href]')];
  const i = stops.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i < 0 || i === stops.length - 1) {
    e.preventDefault();
    stops.at(e.shiftKey ? -1 : 0).focus();
  }
}

export function start(list) {
  drinks = list;
  addEventListener('hashchange', route);
  addEventListener('keydown', key);
  document.querySelectorAll('.close').forEach(b => b.addEventListener('click', close));
  $('#prev').addEventListener('click', () => turn(-1));
  $('#next').addEventListener('click', () => turn(1));
  route();
}
