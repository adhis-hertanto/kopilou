// Calm, eased wheel scrolling, shared by the floor, the drink page and the menu.
// Touch keeps the device's own scrolling, and reduced motion turns the easing off.

export const SPEED = .6;              // share of the wheel's distance that is travelled
const EASE = 160;                     // ms, higher is softer
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// Share of the remaining distance to cover in `ms`, the same on every screen refresh rate.
export const ease = (ms, soft = EASE) => calm.matches ? 1 : 1 - Math.exp(-ms / soft);

export const lines = e => e.deltaMode ? 32 : 1;

export const scrolls = el => getComputedStyle(el).overflowY === 'auto';

// `area` is where the wheel is listened to, `page` is what scrolls.
export function soften(page, area = page) {
  let at = 0, target = 0, before = 0, frameId = 0;

  function frame(now) {
    frameId = 0;
    if (Math.abs(page.scrollTop - at) > 2) return;         // something else scrolled: a key, the scrollbar, a new drink
    at += (target - at) * ease(Math.max(0, Math.min(now - before, 50)));
    before = now;
    if (Math.abs(target - at) < .5) at = target;
    page.scrollTop = at;
    if (at !== target) frameId = requestAnimationFrame(frame);
  }

  area.addEventListener('wheel', e => {
    if (e.ctrlKey || calm.matches || !e.deltaY || !scrolls(page)) return;
    e.preventDefault();
    if (!frameId || Math.abs(page.scrollTop - at) > 2) at = target = page.scrollTop;
    target = Math.max(0, Math.min(page.scrollHeight - page.clientHeight, target + e.deltaY * lines(e) * SPEED));
    if (!frameId) {
      before = performance.now();
      frameId = requestAnimationFrame(frame);
    }
  }, { passive: false });
}
