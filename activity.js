// Dated public snapshot for offline visits and API outages. The live response
// and the visitor's cache take precedence as soon as they are available.
const initialActivity = {
  start: '2025-12-21',
  counts: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,2,0,0,0,2,2,0,0,0,0,0,0,0,0,9,0,0,1,0,17,6,0,0,0,0,0,0,0,0,0,2,1,0,0,0,0,0,0,0,2,0,0,0,0,0,0,17,0,0,0,0,0,19,0,0,0,1,1,1,0,0,0,0,1,1,2,1,0,0,0,0,0,0,6,0,0,0,0,4,2,4,3,0,2,3,0,0,0,2,1,0,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,9,7,0,0,1,2,0,0,0,0,0,0,9,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,4,0,4,0,18,0,2,1,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,0,17,43,0,0,33,27,0,0,0,0,0,0,0,0,0,3,59,36,40,0,0,0,1,133,0,0,0,0,0,15,209,11,0,0,0,4,241,137,45,10,0,0,0,0,9,163,0,0,0,0,0,37,0,0,0,0,0,0,0,0,64,0,0,0,0,0,20,19,78,48,48,49,48,48,48,48,63,164,90,86,48,48,48,48,48,49,98,48,48,48,48,48,48,48,0,6,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  levels: '00000000000000000000000000000000100000010000000010001100000000100101100000000011000000010000001000001000111000011110000001000011110110001101100000000000000000000000000000000000111001100000010000000000100000000000101010111000000000000000000000000100000000000120011000000000121100014000001410001442100001400000100000000200000112222222224332222223222222201100000000000000000'
};

const calendar = document.querySelector('#calendar');
const readout = document.querySelector('#calendar-info');
const dayMs = 86400000;
const dayLabel = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const monthLabel = new Intl.DateTimeFormat('en', {month:'short', timeZone:'UTC'});
const activityKey = 'ShashwatSolanki:calendar-v1';
let displayed;
let summary;
let selected;

function renderActivity(data) {
  const start = Date.parse(data.start);
  const end = start + (data.counts.length - 1) * dayMs;
  if (displayed && end < displayed.end) return;
  if (displayed && displayed.end === end && displayed.data.levels === data.levels &&
      data.counts.every((count, i) => count === displayed.data.counts[i])) return;
  const fragment = document.createDocumentFragment();
  const offset = new Date(start).getUTCDay();
  const cells = [];
  let total = 0;
  data.counts.forEach((count, i) => {
    const date = new Date(start + i * dayMs);
    const week = Math.floor((i + offset) / 7);
    const left = week * 19;
    if (date.getUTCDate() === 1 && week <= 50) {
      const label = document.createElement('span');
      label.style.left = left + 'px';
      label.textContent = monthLabel.format(date);
      fragment.append(label);
    }
    const cell = document.createElement('i');
    cell.style.left = left + 'px';
    cell.style.top = (24 + date.getUTCDay() * 19) + 'px';
    cell.dataset.level = data.levels[i];
    cell.dataset.day = i;
    cells.push(cell);
    fragment.append(cell);
    total += count;
  });
  summary = total.toLocaleString('en') + ' contributions · ' + dayLabel.format(start) + ' – ' + dayLabel.format(end);
  const track = document.createElement('div');
  track.className = 'weeks';
  track.style.width = Math.ceil((cells.length + offset) / 7) * 19 - 4 + 'px';
  track.setAttribute('aria-hidden', 'true');
  track.append(fragment);
  const atEnd = !displayed || calendar.scrollLeft + calendar.clientWidth >= calendar.scrollWidth - 2;
  displayed = {end, cells, data};
  calendar.replaceChildren(track);
  if (atEnd) calendar.scrollLeft = calendar.scrollWidth;
  selected = null;
  readout.textContent = summary;
}

function selectDay(i, keyboard = false) {
  selected?.classList.remove('selected');
  selected = displayed.cells[i];
  if (selected) {
    const count = displayed.data.counts[i];
    const date = Date.parse(displayed.data.start) + i * dayMs;
    readout.textContent = count + ' contribution' + (count === 1 ? '' : 's') + ' on ' + dayLabel.format(date);
  } else {
    readout.textContent = summary;
  }
  selected?.classList.add('selected');
  if (keyboard) selected.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
}
calendar.addEventListener('pointerover', event => {
  if (event.target.dataset.day) selectDay(Number(event.target.dataset.day));
});
calendar.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse') selectDay(null);
});
calendar.addEventListener('blur', () => selectDay(null));
calendar.addEventListener('keydown', event => {
  if (!displayed) return;
  const moves = {ArrowRight:7, ArrowLeft:-7, ArrowUp:-1, ArrowDown:1};
  const delta = moves[event.key];
  if (!delta) return;
  event.preventDefault();
  const last = displayed.cells.length - 1;
  const index = selected ? Number(selected.dataset.day) + delta : last;
  selectDay(Math.max(0, Math.min(last, index)), true);
});

let previousWidth = calendar.clientWidth;
new ResizeObserver(() => {
  const width = calendar.clientWidth;
  if (width < previousWidth && calendar.scrollLeft + previousWidth >= calendar.scrollWidth - 2) {
    calendar.scrollLeft = calendar.scrollWidth;
  }
  previousWidth = width;
}).observe(calendar);

async function updateActivity() {
  // A cached feed avoids an extra network request on repeat visits.
  try {
    const saved = JSON.parse(localStorage.getItem(activityKey));
    if (saved && Number.isFinite(Date.parse(saved.start)) && Array.isArray(saved.counts) &&
        saved.counts.length >= 365 && saved.counts.length <= 371 &&
        saved.levels?.length === saved.counts.length) {
      renderActivity(saved);
      if (displayed.end >= Date.parse(initialActivity.start) + (initialActivity.counts.length - 1) * dayMs &&
          Date.now() - saved.time < 3600000) return;
    }
  } catch { /* Storage is optional. */ }
  if (!displayed) renderActivity(initialActivity);
  try {
    const response = await fetch('https://github-contributions-api.jogruber.de/v4/ShashwatSolanki?y=last', {
      referrerPolicy:'no-referrer', credentials:'omit', signal:AbortSignal.timeout(6500)
    });
    if (!response.ok) return;
    const {contributions: days} = await response.json();
    if (!Array.isArray(days) || days.length < 365 || days.length > 371) return;
    const start = Date.parse(days[0].date);
    if (!days.every((day, index) => Date.parse(day.date) === start + index * dayMs &&
        Number.isInteger(day.count) && day.count >= 0 && Number.isInteger(day.level) &&
        day.level >= 0 && day.level <= 4)) return;
    const latest = {start:days[0].date, counts:days.map(day => day.count),
      levels:days.map(day => day.level).join(''), time:Date.now()};
    if (Date.parse(days.at(-1).date) < displayed.end) return;
    renderActivity(latest);
    localStorage.setItem(activityKey, JSON.stringify(latest));
  } catch { /* Keep the last dated graph if the service is unavailable. */ }
}

const activityObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    activityObserver.disconnect();
    if ('requestIdleCallback' in window) {
      requestIdleCallback(updateActivity, {timeout: 300});
    } else {
      updateActivity();
    }
  }
}, {rootMargin:'500px'});
activityObserver.observe(calendar);
