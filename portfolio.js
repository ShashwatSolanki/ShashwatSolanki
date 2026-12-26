const dialog = document.querySelector('#project-dialog');
const details = document.querySelector('#details');
const index = document.querySelector('#projects');
const theme = document.querySelector('#theme');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function updateTheme() {
  const dark = document.documentElement.classList.contains('night');
  theme.setAttribute('aria-pressed', dark);
  theme.firstElementChild.innerHTML = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>'
    : '<path d="M20.9 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>';
}
theme.addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('night');
  updateTheme();
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch { /* Private storage may be disabled. */ }
});
updateTheme();

const localClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
});
function updateTime() {
  const time = localClock.format(new Date());
  const [hours, minutes] = time.split(':').map(Number);
  const clock = document.querySelector('#clock');
  if (clock.dateTime === time) return;
  clock.dateTime = time;
  clock.textContent = time;
  document.querySelector('#hour').setAttribute('transform', `rotate(${hours * 30 + minutes / 2} 12 12)`);
  document.querySelector('#minute').setAttribute('transform', `rotate(${minutes * 6} 12 12)`);
}
updateTime();
setInterval(updateTime, 15000);

const resumeProjects = ['finmate', 'multitenant', 'docksmith', 'vedant', 'ridam'];
const projectOrder = [...resumeProjects, ...Object.keys(PROJECTS).filter(key => !resumeProjects.includes(key))];

function renderProjects(category) {
  index.replaceChildren();
  for (const key of projectOrder) {
    const project = PROJECTS[key];
    if (category !== 'All' && !project.category.includes(category)) continue;
    const button = document.createElement('button');
    button.className = 'project';
    button.dataset.open = key;
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = `
      <b>${project.name}</b>
      <small>${project.summary}</small>
      <small>${project.tags.slice(0, 2).join(' · ')}</small>
      <span aria-hidden="true">↗</span>`;
    index.append(button);
  }
}

const filters = document.querySelectorAll('.filters button');
for (const button of filters) {
  button.addEventListener('click', () => {
    filters.forEach(item => item.setAttribute('aria-pressed', item === button));
    renderProjects(button.textContent);
  });
}
document.querySelector('#count').textContent = '(' + Object.keys(PROJECTS).length + ')';
renderProjects('All');
document.querySelector('.jump').addEventListener('click', () => filters[0].click());

// Only decode a screenshot when the pointer actually settles on its row.
const peek = document.querySelector('.peek');
const canHover = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 860px)');
let previewTimer, previewTarget;
function hidePreview() {
  if (!previewTarget) return;
  previewTarget = null;
  clearTimeout(previewTimer);
  peek.hidden = true;
}
function schedulePreview(button) {
  hidePreview();
  if (!canHover.matches) return;
  const src = PROJECTS[button.dataset.open].images?.[0];
  if (!src) return;
  previewTarget = button;
  previewTimer = setTimeout(async () => {
    const image = peek.querySelector('img');
    if (image.getAttribute('src') !== 'assets/' + src) image.src = 'assets/' + src;
    try { await image.decode(); } catch { return; }
    if (previewTarget !== button || dialog.open || !button.isConnected || !button.matches(':hover, :focus-visible')) return;
    const bounds = button.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return;
    peek.style.right = (innerWidth - bounds.right + 24) + 'px';
    peek.style.top = (bounds.top > 230 ? bounds.top - 215 : bounds.bottom + 8) + 'px';
    peek.hidden = false;
  }, 160);
}
index.addEventListener('pointerover', event => {
  const button = event.target.closest('.project');
  if (button && !button.contains(event.relatedTarget)) schedulePreview(button);
});
index.addEventListener('focusin', event => {
  if (event.target.matches('.project:focus-visible')) schedulePreview(event.target);
});
index.addEventListener('pointerleave', hidePreview);
index.addEventListener('focusout', hidePreview);
window.addEventListener('scroll', hidePreview, {passive: true});
window.addEventListener('resize', hidePreview);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') hidePreview();
});

function makeGallery(element, project) {
  let current = 0;
  const image = element.querySelector('img');
  const original = element.querySelector('.original');
  const caption = element.querySelector('output');
  const controls = element.querySelectorAll('.controls button');
  function show(step) {
    current = (current + step + project.images.length) % project.images.length;
    image.src = 'assets/' + project.images[current];
    if (original) original.href = image.src;
    image.alt = project.captions?.[current] || project.name + ' screenshot ' + (current + 1);
    if (caption) {
      caption.textContent = (current + 1) + ' / ' + project.images.length;
      if (project.captions) caption.textContent += ' · ' + image.alt;
    }
  }
  controls[0].onclick = () => show(-1);
  controls[1].onclick = () => show(1);
  element.onkeydown = event => {
    if (event.key === 'ArrowRight') show(1);
    if (event.key === 'ArrowLeft') show(-1);
  };
  show(0);
}

function openProject(trigger) {
  hidePreview();
  const key = trigger.dataset.open;
  const project = PROJECTS[key];
  details.innerHTML = `
    <h2 id="title">${project.name}</h2>
    ${project.period ? '<p class="period">' + project.period + '</p>' : ''}
    <div class="tech">${project.tags.join(' · ')}</div>
    <p>${project.desc}</p>
    <ul>${project.points.map(point => '<li>' + point + '</li>').join('')}</ul>`;

  if (project.images) {
    const gallery = document.createElement('div');
    gallery.className = 'gallery';
    gallery.innerHTML = `
      <a class="original" aria-label="Open full-size screenshot in a new tab" title="Open full-size screenshot" target="_blank" rel="noopener"><img alt=""></a>
      <div class="controls">
        <button aria-label="Previous image" title="Previous image">←</button>
        <output></output>
        <button aria-label="Next image" title="Next image">→</button>
      </div>`;
    details.querySelector('.tech').after(gallery);
    makeGallery(dialog, project);
  }
  if (project.repo) {
    const link = document.createElement('a');
    link.href = 'https://github.com/ShashwatSolanki/' + project.repo;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'View on GitHub ↗';
    details.append(link);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open]');
  if (trigger) openProject(trigger);
});
dialog.addEventListener('close', () => {
  dialog.onkeydown = null;
  details.replaceChildren();
});
for (const modal of document.querySelectorAll('dialog')) {
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) modal.close();
  });
}
