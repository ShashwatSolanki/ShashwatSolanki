const dialog = document.querySelector('dialog');
const details = document.querySelector('#details');
const index = document.querySelector('#projects');
const vedant = document.querySelector('#vedant');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function updateTime() {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
  }).format(new Date());
  const [hours, minutes] = time.split(':').map(Number);
  const clock = document.querySelector('#clock');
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

function makeGallery(element, project, start = 0) {
  let current = start;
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
  return () => current;
}

const previewIndex = makeGallery(vedant, PROJECTS.vedant);
function openProject(trigger) {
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
    details.querySelector('p').before(gallery);
    makeGallery(dialog, project, trigger.closest('#vedant') ? previewIndex() : 0);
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
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});

// This is a short illustration of the CLI, not a running shell.
const lines = document.querySelectorAll('.commands code');
function replay() {
  if (reducedMotion.matches) return;
  lines.forEach((line, i) => {
    line.getAnimations().forEach(animation => animation.cancel());
    line.animate([{opacity: 0}, {opacity: 1}], {
      delay: i * 175,
      duration: 130,
      fill: 'backwards'
    });
  });
}
document.querySelector('#replay').addEventListener('click', replay);
const terminalObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    replay();
    terminalObserver.disconnect();
  }
}, {threshold: 0.6});
terminalObserver.observe(document.querySelector('.terminal'));
