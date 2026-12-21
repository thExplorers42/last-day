// The handover map (a UI Kit Frame): one leaver, a ribbon to each new owner, sized by the number of things.
// It only draws what the panel sends it; it calls no API. Build: npm run build:map.
import { events, view } from '@forge/bridge';

const NS = 'http://www.w3.org/2000/svg';
const ROW = 56;
const LEFT = 148; // where ribbons start
let data = null;
let selected = null;

const root = document.getElementById('map');
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const svg = (tag, attrs) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const initials = (name) => {
  const p = String(name).trim().split(/\s+/);
  return ((p[0] || '')[0] || '').concat(p.length > 1 ? p[p.length - 1][0] : '').toUpperCase();
};

function countText(t) {
  if (t.done > 0 && t.done < t.count) return `${t.done} of ${t.count}`;
  return String(t.count);
}

function draw() {
  root.replaceChildren();
  if (!data) return;
  const width = root.clientWidth;
  const height = Math.max(2, data.targets.length) * ROW;
  const top = (height - data.targets.length * ROW) / 2;
  const right = Math.max(LEFT + 80, Math.round(width * 0.46));
  const biggest = Math.max(...data.targets.map((t) => t.count));
  const unit = Math.min((ROW - 16) / biggest, (height - 24) / data.total);
  const thick = (n) => Math.max(3, n * unit);
  root.style.height = `${height}px`;

  const canvas = svg('svg', { width, height, 'aria-hidden': 'true' });
  const sum = data.targets.reduce((n, t) => n + thick(t.count), 0);
  let y = (height - sum) / 2;
  canvas.append(svg('rect', { x: LEFT, y, width: 4, height: sum, rx: 2, class: 'bar' }));
  data.targets.forEach((t, n) => {
    const h = thick(t.count);
    const from = y + h / 2;
    const to = top + n * ROW + ROW / 2;
    const mid = (LEFT + right) / 2;
    const dim = selected && selected !== t.id ? ' dim' : '';
    canvas.append(svg('path', { d: `M${LEFT + 4},${from} C${mid},${from} ${mid},${to} ${right},${to}`, 'stroke-width': h, class: `ribbon ${t.tone}${dim}` }));
    canvas.append(svg('rect', { x: right, y: to - h / 2, width: 4, height: h, rx: 2, class: `end ${t.tone}${dim}` }));
    y += h;
  });
  root.append(canvas);

  const who = el('div', 'leaver');
  who.append(el('span', 'avatar', initials(data.leaver)), el('strong', '', data.leaver), el('span', 'sub', `${data.total} ${data.total === 1 ? 'thing' : 'things'}`));
  root.append(who);

  data.targets.forEach((t, n) => {
    const b = el('button', `target ${t.tone}${selected === t.id ? ' selected' : ''}`);
    b.type = 'button';
    b.style.top = `${top + n * ROW + 4}px`;
    b.style.left = `${right + 10}px`;
    b.setAttribute('aria-pressed', String(selected === t.id));
    const state = t.tone === 'success' ? ', complete' : t.tone === 'danger' ? ', some not changed' : '';
    b.setAttribute('aria-label', `${t.name}: ${countText(t)}, ${t.detail}${state}`);
    b.title = t.detail;
    const words = el('span', 'words');
    words.append(el('span', 'name', t.name), el('span', 'sub', t.detail));
    b.append(el('span', 'count', t.tone === 'success' ? `✓ ${t.count}` : countText(t)), words);
    b.addEventListener('click', () => events.emit('lastday.map.select', { id: selected === t.id ? null : t.id }));
    root.append(b);
  });
}

async function start() {
  await view.theme.enable().catch(() => {});
  await events.on('lastday.map.data', (p) => {
    data = p && p.data;
    selected = (p && p.selected) || null;
    draw();
  });
  let lastWidth = 0;
  new ResizeObserver(() => {
    if (root.clientWidth !== lastWidth) {
      lastWidth = root.clientWidth;
      draw();
    }
  }).observe(root);
  await events.emit('lastday.map.ready');
}
start();
