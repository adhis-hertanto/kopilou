// The address decides what is open: #menu, #<drink id>, or nothing for the floor.
// Also looks after focus and keys while a dialog is open.
import { pointer, sequence, setHover, wake } from './floor.js';
import * as detail from './detail.js';

const $ = s => document.querySelector(s);
const pages = { detail: $('#detail'), menu: $('#menu') };
const behind = ['#floor', '#logo', '#dock', '#view'].map($);
const title = document.title;

let drinks = [], current = null, returnTo = null;

export const isOpen = () => !pages.detail.hidden || !pages.menu.hidden;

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
  const hash = location.hash.slice(1), wasOpen = isOpen();
  current = drinks.find(d => d.id === hash) || null;
  pages.menu.hidden = hash !== 'menu';
  pages.detail.hidden = !current;
  behind.forEach(el => { el.inert = isOpen(); });
  document.title = current ? `${current.name} | Kopilou` : hash === 'menu' ? 'Menu | Kopilou' : title;

  if (isOpen()) {
    setHover(null);
    pointer.over = false;
    const page = current ? pages.detail : pages.menu;
    if (current) {
      const list = sequence(current), i = list.indexOf(current), n = list.length;
      const related = drinks.filter(d => d.group === current.group && d !== current);
      detail.show(current, related, [list[(i + 1) % n], list[(i - 1 + n) % n]]);
    }
    if (!page.contains(document.activeElement)) page.querySelector('.close').focus({ preventScroll: true });
  } else if (wasOpen) {
    (returnTo?.isConnected && returnTo !== document.body ? returnTo : $('#list')).focus({ preventScroll: true });
    returnTo = null;
    wake();
  }
}

function key(e) {
  if (!isOpen()) return;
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
