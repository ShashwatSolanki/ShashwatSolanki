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

function trace() {
  const height = Number(mast.value);
  const y = ground[49] - height;
  const ray = x => y + (ground[450] - y) * (x - 49) / 401;
  let stop = 450;
  for (let x = 50; x < 450; x++) {
    if (ground[x] < ray(x)) {
      stop = x;
      break;
    }
  }
  const clear = stop === 450;
  const color = clear ? 'var(--clear)' : 'var(--block)';
  const note = document.querySelector('#visible');
  note.textContent = clear ? 'Summit visible' : 'Blocked by ridge';
  note.style.color = color;
  document.querySelector('#elevation').textContent = height + ' m';
  document.querySelector('#sight').style.color = color;
  document.querySelector('#tower').setAttribute('d', 'M49 134V' + y);
  document.querySelector('#observer').setAttribute('transform', `translate(49 ${y})`);
  document.querySelector('#ray').setAttribute('d', `M49 ${y}L${stop} ${ray(stop)}`);
  document.querySelector('#shadow').setAttribute('d', `M${stop} ${ray(stop)}L450 52`);
  document.querySelector('#hit').setAttribute('cx', stop);
  document.querySelector('#hit').setAttribute('cy', ray(stop));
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
