const stamps = {
  ridge: ['Clear skies', 'Find an unobstructed line of sight.'],
  cache: ['Cache hit', 'Reuse every layer of a build.'],
  audit: ['Sharp eye', 'Investigate a payment discrepancy.'],
  queens: ['Checkmate?', 'Solve the puzzle behind the portrait.']
};
const collection = document.querySelector('#collection');
const stampBook = document.querySelector('#stamps');
const earned = document.querySelector('#earned');
let toastTimer;
const found = new Set();
try {
  for (const key of JSON.parse(localStorage.getItem('portfolio-stamps') || '[]')) {
    if (Object.hasOwn(stamps, key)) found.add(key);
  }
} catch { /* The collection also works in memory. */ }

function renderStamps() {
  collection.textContent = 'Stamps ' + found.size + '/' + Object.keys(stamps).length;
  stampBook.querySelector('ul').innerHTML = Object.entries(stamps).map(([key, [name, hint]]) =>
    `<li><b>${found.has(key) ? '✓ ' + name : 'Uncollected'}</b> ${hint}</li>`).join('');
}
function award(key) {
  if (found.has(key)) return;
  found.add(key);
  renderStamps();
  try {
    localStorage.setItem('portfolio-stamps', JSON.stringify([...found]));
  } catch {}
  const modal = document.querySelector('dialog[open]');
  (modal || document.body).append(earned);
  earned.hidden = false;
  earned.textContent = 'Stamp collected: ' + stamps[key][0];
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { earned.hidden = true; }, 2400);
}
renderStamps();
collection.onclick = () => stampBook.showModal();

const palette = document.querySelector('#palette');
const search = document.querySelector('#search');
const results = document.querySelector('#results');
const find = document.querySelector('#find');
const commands = [
  ...['work','playground','archive','notebook','experience','about','achievements','contact'].map(id => {
    const section = document.getElementById(id);
    return [section.querySelector('h2').textContent, 'Go to', () => {
      if (location.hash === '#' + id) section.scrollIntoView();
      else location.hash = id;
    }];
  }),
  ['Download résumé', 'PDF', () => document.querySelector('.end [download]').click()],
  ['Switch light / dark theme', 'Action', () => theme.click()],
  ['Collected stamps', 'Discover', () => collection.click()],
  ...projectOrder.map(key => [PROJECTS[key].name, 'Project', () => location.assign(projectURL(key)), PROJECTS[key].tags.join(' ')]),
  ...[...document.querySelectorAll('.end a[href^="https"], .email')].map(a =>
    [a.classList.contains('email') ? 'Email Shashwat' : a.textContent, 'Link', () => a.click()])
];
const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let current = 0;
function highlight(index) {
  if (!results.childElementCount) return;
  const items = results.children;
  current = (index + items.length) % items.length;
  for (const item of items) item.setAttribute('aria-selected', item === items[current]);
  search.setAttribute('aria-activedescendant', items[current].id);
  items[current].scrollIntoView({block:'nearest', behavior:'instant'});
}
function showResults() {
  results.replaceChildren();
  search.removeAttribute('aria-activedescendant');
  const words = plain(search.value.trim()).split(/\s+/);
  commands.forEach(([label, category, run, keywords = ''], i) => {
    const match = plain([label, category, keywords].join(' '));
    if (!words.every(word => match.includes(word))) return;
    const item = document.createElement('div');
    item.id = 'cmd-' + i;
    item.setAttribute('role', 'option');
    item.innerHTML = `<span>${label}</span><small>${category}</small>`;
    item.onclick = () => { palette.close(); run(); };
    results.append(item);
  });
  if (!results.childElementCount) results.textContent = 'No matches';
  highlight(0);
}
function quickFind() {
  hidePreview();
  search.value = '';
  palette.showModal();
  showResults();
  search.focus();
}
if (/Mac|iPhone|iPad/.test(navigator.platform)) find.querySelector('kbd').textContent = '⌘ K';
find.onclick = quickFind;
search.oninput = showResults;
search.addEventListener('keydown', e => {
  if (e.isComposing || !['ArrowDown','ArrowUp','Enter'].includes(e.key)) return;
  e.preventDefault();
  if (e.key === 'Enter') results.children[current]?.click();
  else highlight(current + (e.key === 'ArrowDown' ? 1 : -1));
});
document.addEventListener('keydown', e => {
  if ((!e.ctrlKey && !e.metaKey) || e.key.toLowerCase() !== 'k') return;
  e.preventDefault();
  if (palette.open) return palette.close();
  document.querySelector('dialog[open]')?.close();
  quickFind();
});

try {
  if (!localStorage.getItem('signed') && !reducedMotion.matches) {
    document.querySelector('.signature').classList.add('signing');
    localStorage.setItem('signed', 'yes');
  }
} catch {}

if (!reducedMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('inked');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.timeline .row').forEach(row => reveal.observe(row));
}

// Keep a tap as the puzzle shortcut. Move only the portrait, never the layout.
const portrait = document.querySelector('.portrait');
portrait.querySelector('img').draggable = false;
let drag;
portrait.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary) return;
  const rect = portrait.getBoundingClientRect();
  drag = {x:e.clientX, y:e.clientY, min:-rect.left + 12, max:document.documentElement.clientWidth - rect.right - 12};
  portrait.setPointerCapture(e.pointerId);
});
portrait.addEventListener('pointermove', e => {
  if (!portrait.hasPointerCapture(e.pointerId)) return;
  const x = Math.min(drag.max, Math.max(drag.min, e.clientX - drag.x));
  const y = Math.min(100, Math.max(-100, e.clientY - drag.y));
  if (!drag.moved && Math.hypot(x, y) < 6) return;
  drag.moved = true;
  portrait.classList.add('dragging');
  portrait.style.translate = x + 'px ' + y + 'px';
});
portrait.addEventListener('lostpointercapture', () => {
  portrait.classList.remove('dragging');
  portrait.style.translate = '';
});
portrait.addEventListener('click', e => {
  if (e.detail && drag?.moved) e.stopImmediatePropagation();
  drag = null;
}, true);
