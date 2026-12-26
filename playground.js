// Small, deterministic simulations. Only the selected one has a DOM or listeners.
const stage = document.querySelector('#experiment');
const labButtons = document.querySelectorAll('[data-lab]');
const labs = { finmate, aegis, reconai, nqueen };
let leaveLab;

function selectLab(key) {
  if (stage.dataset.lab === key) return;
  leaveLab?.();
  stage.dataset.lab = key;
  labButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.lab === key));
  stage.innerHTML = `
    <div class="scenario">
      <small>Simulation · Sample data</small>
      <h3></h3>
      <div class="choices"></div>
      <a href="${projectURL(key)}">Inside ${PROJECTS[key].name} ↗</a>
    </div>
    <div class="trace"></div>`;
  leaveLab = labs[key](stage.querySelector('h3'), stage.querySelector('.choices'), stage.querySelector('.trace'));
}
labButtons.forEach(button => button.addEventListener('click', () => selectLab(button.dataset.lab)));

function visitFragment() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.dataset.lab) {
    selectLab(target.dataset.lab);
    document.querySelector('#playground').scrollIntoView({behavior: 'instant'});
  }
  if (target?.matches('#notebook details')) {
    target.open = true;
    target.scrollIntoView({behavior: 'instant'});
  }
}
window.addEventListener('hashchange', visitFragment);
visitFragment();
if (!stage.dataset.lab) selectLab('finmate');

function options(parent, labels, choose) {
  labels.forEach((label, index) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', () => {
      for (const option of parent.children) option.setAttribute('aria-pressed', option === button);
      choose(index);
    });
    parent.append(button);
  });
  parent.firstElementChild.click();
}

function finmate(title, choices, trace) {
  title.textContent = 'Ask FinMate a question';
  trace.setAttribute('aria-live', 'polite');
  const invoice = 8000;
  const surplus = 42000 - 35000;
  const money = value => '₹' + value.toLocaleString('en-IN');
  const conversations = [
    ['Can I save ₹10,000 this month?', 'Budget', 'Income ₹42,000 · Expenses ₹35,000',
      `You have ${money(surplus)} left. You’re ${money(10000 - surplus)} short of your goal.`],
    ['What if my invoice gets paid?', 'Invoice → Budget', `Pending invoice #24 · ${money(invoice)}`,
      `That would raise the surplus from ${money(surplus)} to ${money(surplus + invoice)}, leaving ${money(surplus + invoice - 10000)} after saving ₹10,000.`],
    ['And if I invest half the rest?', 'Budget → Investment', 'After invoice and savings · ₹5,000 available',
      `Half is ${money((surplus + invoice - 10000) / 2)}. Investing that much would leave the other half in cash.`]
  ];
  options(choices, conversations.map(row => row[0]), index => {
    const [, route, context, reply] = conversations[index];
    trace.innerHTML = `<div class="exchange">
      <small>Agent handoff</small><strong>${route}</strong>
      <small>From the ledger</small><span>${context}</span>
      <p>${reply}</p></div>`;
  });
}

function aegis(title, choices, trace) {
  title.textContent = 'One database, two organizations';
  const companies = ['Orchid', 'Cobalt'];
  const rows = [[0,'Review the API contract'], [1,'Prepare payroll'], [1,'Plan a release'], [0,'Deploy to staging']];
  trace.innerHTML = `<div class="scope"></div><ul></ul><output></output>`;
  options(choices, companies, org => {
    trace.querySelector('.scope').textContent = `WHERE org_id = ${org + 1}`;
    let visible = 0;
    trace.querySelector('ul').innerHTML = rows.map(([owner, task]) => {
      if (owner === org) visible++;
      return `<li><small>org ${owner + 1}</small>${owner === org ? task : '<i>Access denied</i>'}</li>`;
    }).join('');
    trace.querySelector('output').textContent = `${companies[org]} · ${visible} of ${rows.length} tasks visible`;
  });
}

function reconai(title, choices, trace) {
  title.textContent = 'Reconcile a batch of payments';
  const payments = [
    ['P-01', 820, [820]], ['P-02', 500, [350]], ['P-03', 700, [700]], ['P-04', 300, [300,300]]
  ];
  const run = document.createElement('button');
  choices.append(run);
  let matched = false;
  function render() {
    run.textContent = matched ? 'Reset batch' : 'Match payments';
    trace.innerHTML = `<table><thead><tr><th>Ref</th><th>Due</th><th>Paid</th><th>Review</th></tr></thead><tbody></tbody></table>
      <output>${matched ? '2 matched · 2 exceptions' : '4 payments awaiting review'}</output>`;
    for (const [ref, due, deposits] of payments) {
      const difference = deposits.reduce((a,b) => a + b, 0) - due;
      const row = trace.querySelector('tbody').insertRow();
      row.innerHTML = `<td>${ref}</td><td>₹${due}</td><td>${deposits.join(' + ')}</td>
        <td>${!matched ? 'Pending' : !difference ? 'Matched' : '<button>Inspect ↗</button>'}</td>`;
      const inspect = row.querySelector('button');
      if (!inspect) continue;
      inspect.setAttribute('aria-label', 'Inspect ' + ref);
      inspect.onclick = () => {
        trace.querySelectorAll('tr').forEach(item => item.classList.toggle('reviewing', item === row));
        trace.querySelector('output').textContent = difference < 0
          ? `${ref} · Partial payment. ₹${-difference} still due.`
          : `${ref} · Possible duplicate. Review the extra ₹${difference}.`;
        award('audit');
      };
    }
  }
  run.onclick = () => { matched = !matched; render(); };
  render();
}

function nqueen(title, choices, trace) {
  title.textContent = 'Six queens, one safe square at a time';
  choices.innerHTML = '<button>Play</button><button>Step</button><button>Reset</button>';
  const [play, step, reset] = choices.children;
  const size = 6;
  // Capture placements and removals, stopping at the first complete solution.
  const frames = [{positions: [], action: 'Ready'}];
  function solve(positions) {
    const row = positions.length;
    if (row === size) return true;
    for (let col = 0; col < size; col++) {
      if (positions.some((other, i) => other === col || Math.abs(other - col) === row - i)) continue;
      const next = [...positions, col];
      frames.push({positions:next, action:'Place ' + 'ABCDEF'[col] + (size - row)});
      if (solve(next)) return true;
      frames.push({positions, action:'Backtrack from ' + 'ABCDEF'[col] + (size - row)});
    }
    return false;
  }
  solve([]);
  trace.innerHTML = '<div class="solver" role="img"></div><output></output>';
  const grid = trace.querySelector('.solver');
  const cells = Array.from({length:size * size}, (_, i) => {
    const cell = document.createElement('span');
    if ((Math.floor(i / size) + i) % 2) cell.className = 'shade';
    grid.append(cell);
    return cell;
  });
  let frame = 0, timer;
  function pause() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Play';
  }
  function show(index) {
    frame = index;
    const {positions, action} = frames[frame];
    const done = frame === frames.length - 1;
    if (done) pause();
    step.disabled = done;
    play.textContent = done ? 'Replay' : timer ? 'Pause' : 'Play';
    cells.forEach((cell, i) => {
      const value = positions[Math.floor(i / size)] === i % size ? '♛' : '';
      if (cell.textContent !== value) cell.textContent = value;
    });
    grid.setAttribute('aria-label', 'Queen columns by row: ' + (positions.map(x => x+1).join(', ') || 'empty'));
    trace.querySelector('output').textContent = `${frame} / ${frames.length-1} · ${done ? 'Solved' : action}`;
  }
  play.onclick = () => {
    if (timer) return pause();
    if (step.disabled) show(0);
    timer = setInterval(() => show(frame + 1), reducedMotion.matches ? 600 : 235);
    play.textContent = 'Pause';
  };
  step.onclick = () => { pause(); show(frame + 1); };
  reset.onclick = () => { pause(); show(0); };
  show(0);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && timer) pause();
  });
  observer.observe(stage);
  const visibility = () => { if (document.hidden && timer) pause(); };
  document.addEventListener('visibilitychange', visibility);
  return () => {
    pause();
    observer.disconnect();
    document.removeEventListener('visibilitychange', visibility);
  };
}
