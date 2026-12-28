// The full menu list, with "Visit us" at the end.

function element(tag, text, props = {}) {
  const el = Object.assign(document.createElement(tag), props);
  el.textContent = text;
  return el;
}

function section(title, children, className = '') {
  const el = element('section', '', { className });
  el.append(element('h3', title), ...children);
  return el;
}

// One line in "Visit us". It is a link when there is somewhere to go.
function line(label, value, href) {
  const el = href ? element('a', '', { href }) : element('p', '');
  if (href?.startsWith('https:')) Object.assign(el, { target: '_blank', rel: 'noopener' });
  el.append(...[label, value].filter(Boolean).map(text => element('span', text)));
  return el;
}

const text = value => (Array.isArray(value) ? value : [value ?? '']).map(v => String(v).trim()).filter(Boolean).join('\n');
const web = value => /^https:\/\//.test(value) ? value : '';

// Empty fields leave no trace. With nothing filled in there is no section at all.
function visit(site) {
  const address = text(site.address), map = web(text(site.mapLink)), hours = text(site.openingHours);
  const phone = text(site.phone), instagram = text(site.instagram);
  const handle = instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
  const lines = [
    address && line('Address', address),
    map && line('Open in Maps', '', map),
    hours && line('Hours', hours),
    phone && line('Phone', phone, `tel:${phone.replace(/[^\d+]/g, '')}`),
    handle && line('Instagram', `@${handle}`, `https://www.instagram.com/${encodeURIComponent(handle)}/`),
  ].filter(Boolean);
  return lines.length ? [section('Visit us', lines, 'visit')] : [];
}

export function start(drinks, groups, site, open) {
  const extras = [...new Set(drinks.flatMap(d => d.extras || []))];
  document.querySelector('#cols').append(
    ...groups.map(group => section(group, drinks.filter(d => d.group === group).map(d => {
      const button = element('button', d.name);
      button.addEventListener('click', () => open(d.id));
      return button;
    }))),
    ...(extras.length ? [section('Extras', extras.map(name => element('p', name)))] : []),
    ...visit(site),
  );
}
