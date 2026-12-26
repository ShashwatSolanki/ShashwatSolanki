// Sample the illustrative terrain once. In SVG coordinates, smaller y is higher.
const mast = document.querySelector('#mast');
const sample = (points) => {
  let samples = [];
  for(let i=1;i<points.length;i++){
    const [x,y] = points[i-1], [end,limit] = points[i];
    for(let n=x;n<end;n++){
      const t=(n-x)/(end-x);
      const rocks = Math.sin(t*Math.PI)*(Math.sin(n*.31)+.6*Math.cos(n*.71)+.33*Math.sin(n*1.7));
      samples.push(y+(limit-y)*t+rocks*2.7);
    }
  }
  samples.push(points.at(-1)[1]);
  return samples;
};
const ground = sample([[0,138],[20,123],[49,134],[110,167],[151,157],[180,119],[194,123],[227,79],[246,63],[265,87],[283,82],[337,135],[371,110],[416,91],[450,52],[478,84],[500,94]]);
const profile = (samples,attrs) => '<path '+attrs+' d="M0 190 '+samples.map((y,x)=>'L'+x+' '+y.toFixed(1)).join(' ')+'V190Z"/>';
document.querySelector('#profiles').innerHTML =
  profile(sample([[0,69],[44,76],[89,42],[152,95],[189,83],[254,95],[312,51],[332,56],[368,22],[436,83],[500,47]]),'fill="currentColor" opacity=".11"')+
  profile(sample([[0,118],[71,97],[90,104],[140,76],[182,96],[277,109],[309,77],[335,83],[383,62],[451,92],[500,71]]),'fill="currentColor" opacity=".21"')+
  profile(ground,'fill="var(--mountain)" stroke="currentColor" stroke-width="2"')+
  profile(ground,'fill="url(#lines)"');

const terrain = document.querySelector('#terrain');
const observer = document.querySelector('#observer');
const destination = document.querySelector('#destination');
const positions = { observer: 49, destination: 450 };
const bounds = { observer: [16, 175], destination: [280, 475] };
const note = document.querySelector('#visible');
const elevation = document.querySelector('#elevation');
let previousClear;

function trace() {
  const { observer: start, destination: end } = positions;
  const height = Number(mast.value);
  const y = ground[start] - height;
  const ray = x => y + (ground[end] - y) * (x - start) / (end - start);
  let stop = end;
  for (let x = start + 1; x < end; x++) {
    if (ground[x] < ray(x)) {
      stop = x;
      break;
    }
  }
  const clear = stop === end;
  const label = clear ? (end === 450 ? 'Summit visible' : 'Flag visible') : 'Blocked by ridge';
  if (note.textContent !== label) note.textContent = label;
  if (previousClear !== clear) {
    previousClear = clear;
    note.style.color = clear ? 'var(--clear)' : 'var(--block)';
    document.querySelector('#sight').style.color = note.style.color;
    if (clear) award('ridge');
  }
  if (elevation.textContent !== height + ' m') elevation.textContent = height + ' m';
  document.querySelector('#tower').setAttribute('d', 'M' + start + ' ' + ground[start] + 'V' + y);
  observer.setAttribute('transform', `translate(${start} ${y})`);
  destination.setAttribute('transform', `translate(${end} ${ground[end]})`);
  document.querySelector('#ray').setAttribute('d', `M${start} ${y}L${stop} ${ray(stop)}`);
  document.querySelector('#shadow').setAttribute('d', `M${stop} ${ray(stop)}L${end} ${ground[end]}`);
  document.querySelector('#hit').setAttribute('cx', stop);
  document.querySelector('#hit').setAttribute('cy', ray(stop));
}
for (const marker of [observer, destination]) {
  const key = marker.id;
  const [min, max] = bounds[key];
  marker.setAttribute('aria-valuemin', min);
  marker.setAttribute('aria-valuemax', max);
  marker.setAttribute('aria-valuenow', positions[key]);
  function move(x) {
    positions[key] = Math.max(min, Math.min(max, Math.round(x)));
    // Leave room for the observer ring even on the higher parts of the ridge.
    if (marker === observer) mast.max = Math.min(120, Math.floor(ground[positions[key]]) - 12);
    marker.setAttribute('aria-valuenow', positions[key]);
    trace();
  }
  let startX, startY, scaleX, scaleY;
  marker.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const rect = terrain.getBoundingClientRect();
    scaleX = 500 / rect.width;
    scaleY = 188 / rect.height;
    startX = positions[key] - event.clientX * scaleX;
    startY = Number(mast.value) + event.clientY * scaleY;
    marker.setPointerCapture(event.pointerId);
  });
  marker.addEventListener('pointermove', event => {
    if (!marker.hasPointerCapture(event.pointerId)) return;
    if (marker === observer) mast.value = Math.round(startY - event.clientY * scaleY);
    move(startX + event.clientX * scaleX);
  });
  marker.addEventListener('keydown', event => {
    const x = positions[key];
    const keys = {Home:min, End:max, ArrowLeft:x-5, ArrowRight:x+5, ArrowUp:x+5, ArrowDown:x-5};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    move(keys[event.key]);
  });
}
mast.addEventListener('input', trace);
trace();

// Model the four example layers locally. Input only affects COPY and its descendants.
const message = document.querySelector('#message');
const snapshots = new Set();
const steps = ['FROM alpine:3.18', 'RUN mkdir /app', 'COPY hello.txt /app/', 'RUN cat /app/hello.txt'];
const layers = document.querySelector('.layers');
layers.innerHTML = steps.map(step => '<div><code>' + step + '</code><small></small></div>').join('');
function rebuild() {
  const first = !snapshots.size;
  const hits = snapshots.has(message.value) ? 4 : first ? 0 : 2;
  snapshots.add(message.value);
  if (hits === 4) award('cache');
  document.querySelector('#result').textContent = hits + ' of 4 cached';
  document.querySelector('#greeting').textContent = '› ' + message.value;
  layers.querySelectorAll('small').forEach((label, i) => {
    label.textContent = i < hits ? 'CACHED' : 'BUILT';
    label.classList.toggle('hit', i < hits);
    if (!first && !reducedMotion.matches) {
      label.getAnimations().forEach(animation => animation.cancel());
      label.animate([{opacity:.2, transform:'translateX(-5px)'}, {opacity:1, transform:'translateX(0)'}],
        {duration:180, delay:i * 70, fill:'backwards'});
    }
  });
}
document.querySelector('#build-form').addEventListener('submit', event => {
  event.preventDefault();
  rebuild();
});
rebuild();

const puzzle = document.querySelector('#puzzle');
const board = puzzle.querySelector('.board');
const queens = new Set();
const squares = Array.from({length:16}, (_, position) => {
  const square = document.createElement('button');
  const row = Math.floor(position / 4);
  const column = position % 4;
  square.classList.toggle('shade', (row + column) % 2 === 1);
  square.setAttribute('aria-label', 'Queen on ' + 'ABCD'[column] + (4 - row));
  square.addEventListener('click', () => {
    if (queens.has(position)) queens.delete(position);
    else if (queens.size < 4) queens.add(position);
    drawBoard();
  });
  board.append(square);
  return square;
});
function drawBoard() {
  let conflict = false;
  squares.forEach((square, position) => {
    const occupied = queens.has(position);
    const attacked = occupied && [...queens].some(other => {
      const dx = Math.abs(position % 4 - other % 4);
      const dy = Math.abs(Math.floor(position / 4) - Math.floor(other / 4));
      return position !== other && (!dx || !dy || dx === dy);
    });
    conflict ||= attacked;
    square.setAttribute('aria-pressed', occupied);
    square.classList.toggle('attacked', attacked);
    square.textContent = occupied ? '♛' : '';
  });
  const won = !conflict && queens.size === 4;
  board.classList.toggle('won', won);
  if (won) award('queens');
  document.querySelector('#score').textContent = won ? 'Solved! No queens in danger.' :
    conflict ? 'Queens in conflict' : queens.size + ' of 4 placed';
}
document.querySelector('.portrait').addEventListener('click', () => {
  drawBoard();
  puzzle.showModal();
});
document.querySelector('#reset-board').addEventListener('click', () => {
  queens.clear();
  drawBoard();
});
