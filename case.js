const project = PROJECTS[document.body.dataset.project];
if (project.images) addGallery(document.querySelector('#captures'), project, document);

const metrics = [...document.querySelectorAll('[data-metric]')];
if (metrics.length) {
  const picker = document.createElement('div');
  picker.className = 'metrics';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Metric to display');
  for (const metric of metrics) {
    const button = document.createElement('button');
    button.textContent = metric.dataset.metric;
    button.setAttribute('aria-pressed', !metric.hidden);
    button.onclick = () => {
      for (const item of metrics) item.hidden = item !== metric;
      for (const item of picker.children) item.setAttribute('aria-pressed', item === button);
    };
    picker.append(button);
  }
  metrics[0].before(picker);
}

const copyLink = document.querySelector('#copy-link');
copyLink.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    copyLink.textContent = 'Link copied';
    setTimeout(() => { copyLink.textContent = 'Copy link'; }, 1800);
  } catch {
    window.prompt('Project URL', location.href);
  }
});

const stages = [...document.querySelectorAll('[data-step]')];
if (stages.length) {
  const flow = document.querySelector('.flow');
  const controls = document.createElement('div');
  controls.className = 'tour';
  controls.innerHTML = `
    <div>
      <button class="tour-play">Play 30s walkthrough</button>
      <span></span>
      <button title="Previous step" aria-label="Previous step">←</button>
      <button title="Next step" aria-label="Next step">→</button>
    </div>
    <p aria-live="polite"></p>`;
  flow.after(controls);
  const [play, back, next] = controls.querySelectorAll('button');
  const caption = controls.querySelector('p');
  const counter = controls.querySelector('span');
  let current = 0;
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = current === stages.length - 1 ? 'Replay walkthrough' : 'Play 30s walkthrough';
  }
  function focusStage(index) {
    current = index;
    for (const stage of stages) stage.setAttribute('aria-pressed', stage === stages[index]);
    counter.textContent = (index + 1) + ' / ' + stages.length;
    caption.textContent = stages[index].dataset.step;
    back.disabled = index === 0;
    next.disabled = index === stages.length - 1;
    if (!timer) stop();
  }
  stages.forEach((stage, index) => {
    stage.onclick = () => { stop(); focusStage(index); };
  });
  back.onclick = () => stages[current - 1].click();
  next.onclick = () => stages[current + 1].click();
  play.onclick = () => {
    if (timer) return stop();
    if (next.disabled) focusStage(0);
    play.textContent = 'Pause';
    timer = setInterval(() => {
      if (next.disabled) stop();
      else focusStage(current + 1);
    }, 30000 / stages.length);
  };
  focusStage(0);
  new IntersectionObserver(([entry]) => {
    if (timer && !entry.isIntersecting) stop();
  }).observe(controls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
