const dialog = document.querySelector('#project-dialog');
const details = document.querySelector('#details');
const index = document.querySelector('#projects');
const localClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
});
function updateTime() {
  const time = localClock.format(new Date());
  const [hours, minutes] = time.split(':').map(Number);
  const clock = document.querySelector('#clock');
  if (clock.dateTime === time) return;
  const skyline = document.querySelector('.skyline');
  skyline.dataset.light = hours < 6 || hours >= 19 ? 'night' : hours < 8 || hours >= 17 ? 'twilight' : 'day';
  clock.dateTime = time;
  clock.textContent = time;
  document.querySelector('#hour').setAttribute('transform', `rotate(${hours * 30 + minutes / 2} 12 12)`);
  document.querySelector('#minute').setAttribute('transform', `rotate(${minutes * 6} 12 12)`);
}
updateTime();
setInterval(updateTime, 15000);

const resumeProjects = ['aegis', 'docksmith', 'finmate', 'vedant', 'reconai', 'ridam'];
const projectOrder = [...resumeProjects, ...Object.keys(PROJECTS).filter(key => !resumeProjects.includes(key))];

function renderProjects(category) {
  index.replaceChildren();
  let secondary = false;
  for (const key of projectOrder) {
    const project = PROJECTS[key];
    if (category !== 'All' && !project.category.includes(category)) continue;
    if (!secondary && !resumeProjects.includes(key)) {
      const heading = document.createElement('h3');
      heading.textContent = 'Other projects & coursework';
      index.append(heading);
      secondary = true;
    }
    const row = document.createElement('div');
    row.className = 'project-entry';
    const link = document.createElement('a');
    link.href = projectURL(key);
    link.textContent = '↗';
    link.title = 'Open ' + project.name + ' case study';
    link.setAttribute('aria-label', link.title);
    const button = document.createElement('button');
    button.className = 'project';
    button.dataset.open = key;
    button.title = 'Quick view: ' + project.name;
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = `
      <b>${project.name}</b>
      <small>${project.summary}</small>
      <small>${project.tags.slice(0, 2).join(' · ')}</small>`;
    row.append(button, link);
    index.append(row);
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

  const page = document.createElement('a');
  page.className = 'case-link';
  page.href = projectURL(key);
  page.textContent = 'Full project page ↗';
  details.querySelector('.tech').after(page);
  if (project.images) {
    const mount = document.createElement('div');
    page.after(mount);
    addGallery(mount, project, dialog);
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

function projectURL(key) {
  const base = location.protocol === 'file:' ? 'https://shashwatsolanki.github.io/ShashwatSolanki/' : '';
  return base + 'projects/' + key + '/';
}

if (location.protocol === 'file:') {
  for (const link of document.querySelectorAll('a[href^="projects/"]')) {
    link.href = projectURL(link.getAttribute('href').split('/')[1]);
  }
}
