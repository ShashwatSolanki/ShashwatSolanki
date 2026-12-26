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

function makeGallery(element, project, keyboard) {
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
  keyboard.onkeydown = event => {
    if (event.key === 'ArrowRight') show(1);
    if (event.key === 'ArrowLeft') show(-1);
  };
  show(0);
}

function addGallery(container, project, keyboard) {
  const gallery = document.createElement('div');
  gallery.className = 'gallery';
  gallery.innerHTML = `
    <a class="original" aria-label="Open full-size screenshot in a new tab" title="Open full-size screenshot" target="_blank" rel="noopener"><img alt=""></a>
    <div class="controls">
      <button aria-label="Previous image" title="Previous image">←</button>
      <output></output>
      <button aria-label="Next image" title="Next image">→</button>
    </div>`;
  container.append(gallery);
  makeGallery(container, project, keyboard);
}
