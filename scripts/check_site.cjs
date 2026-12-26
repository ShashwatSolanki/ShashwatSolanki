// Run against the actual Pages artifact with Chrome and playwright-core.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const root = path.resolve(process.argv[2]);
const prefix = '/ShashwatSolanki/';
const types = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
  jpeg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', pdf: 'application/pdf'
};
const errors = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/favicon.ico') return res.writeHead(204).end();
  const relative = url.pathname.slice(prefix.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
  if (!url.pathname.startsWith(prefix) || !/^[\w./-]+$/.test(relative) || relative.includes('..')) {
    errors.push(req.url);
    return res.writeHead(404).end();
  }
  const filename = path.join(root, relative);
  if (!fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
    errors.push(req.url);
    return res.writeHead(404).end();
  }
  const bytes = fs.readFileSync(filename);
  const type = relative.split('.').pop();
  if (type !== 'html') {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    if (url.searchParams.get('v') !== hash) errors.push('Stale asset URL: ' + req.url);
  }
  res.writeHead(200, {'Content-Type': types[type], 'Cache-Control': type === 'html' ? 'no-cache' : 'public, max-age=600'});
  res.end(bytes);
});

async function check(page, home) {
  page.setDefaultTimeout(6500);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(home);
  const el = s => page.locator(s);
  const click = s => el(s).click();
  const text = s => el(s).innerText();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 390, 540, 720, 721, 860, 861, 1024, 1280]) {
    await page.setViewportSize({width, height:850});
    assert(await page.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth &&
        rect('nav').x > rect('.signature').right && rect('nav').right < rect('.location').left &&
        getComputedStyle(document.querySelector('.features')).display === 'grid' &&
        [...document.querySelectorAll('.demo')].every(d => d.scrollWidth <= d.clientWidth + 1);
    }), 'Layout at ' + width);
  }
  assert.equal(await el('#projects .project').count(), 12);
  assert.equal(await el('.gallery img').count(), 0);
  await el('#mast').press('End');
  assert.equal(await text('#visible'), 'Summit visible');
  await el('#destination').press('ArrowLeft');
  assert.equal(await el('#destination').getAttribute('aria-valuenow'), '445');
  await click('#compile');
  assert.equal(await el('.hit').count(), 4);
  await el('#message').fill('New content');
  await el('#message').press('Enter');
  assert.equal(await el('.hit').count(), 2);
  await click('.choices button:nth-child(2)');
  assert.match(await text('.trace'), /15,000/);
  await click('#demo-aegis');
  assert.doesNotMatch(await text('.trace'), /payroll/);
  await click('.choices button:last-child');
  assert.match(await text('.trace'), /payroll/);
  await click('#demo-reconai');
  await click('.choices button');
  await el('.trace button').first().click();
  assert.match(await text('.trace output'), /Partial/);
  await el('.trace button').last().click();
  assert.match(await text('.trace output'), /duplicate/);
  await click('#demo-nqueen');
  await click('.choices button:nth-child(2)');
  assert.match(await text('.trace output'), /^1 /);
  const actions = await el('.choices').evaluate(div => {
    const step = div.children[1];
    const trace = document.querySelector('.trace output');
    const log = [];
    while (!step.disabled && log.length < 100) {
      step.click();
      log.push(trace.textContent);
    }
    return log;
  });
  assert(actions.some(action => action.includes('Backtrack')));
  assert.match(actions.at(-1), /Solved/);
  await click('.portrait');
  for (const i of [1,7,8,14]) await el('.board button').nth(i).click();
  assert.equal(await el('.board.won').count(), 1);
  await page.keyboard.press('Escape');
  assert.match(await text('#collection'), /4\/4/);
  await page.keyboard.press('Control+k');
  await el('#search').fill('theme');
  await page.keyboard.press('Enter');
  await page.reload();
  assert.equal(await el('html.night').count(), 1);
  assert.match(await text('#collection'), /4\/4/);
  const download = page.waitForEvent('download');
  await click('[download]');
  assert(fs.readFileSync(await (await download).path()).equals(fs.readFileSync(path.join(root,'assets/Shashwat-Solanki-Resume.pdf'))));
  await click('#find');
  await el('#search').fill('finmate');
  await page.keyboard.press('Enter');
  await page.waitForURL(home + 'projects/finmate/');
  await click('.case-actions a[href*="note-"]');
  await el('#note-finmate[open]').waitFor();
  await click('#note-finmate a');
  assert.equal(await el('#experiment').getAttribute('data-lab'), 'finmate');
  console.log('Layouts, cache versions, demos, stamps, theme, download, palette and notebook passed.');
  const urls = [];
  for (const item of await el('.project').all()) {
    await item.click();
    const title = await item.locator('b').textContent();
    assert.equal(await text('#title'), title);
    urls.push([title, await el('.case-link').evaluate(a => a.href)]);
    const image = el('.gallery img');
    if (await image.count()) {
      const count = Number((await text('.gallery output')).split(' ')[2]);
      for (let i=0; i<count; i++) {
        await image.evaluate(img => img.decode());
        assert.equal(await image.evaluate(img => img.src), await el('.original').evaluate(a => a.href));
        await page.keyboard.press('ArrowRight');
      }
    }
    await page.keyboard.press('Escape');
  }
  assert.equal(new Set(urls.map(([,url]) => url)).size, urls.length);
  for (const [name,url] of urls) {
    await page.goto(url);
    assert.equal(await text('h1'), name);
    assert.equal(await el('.flow li').count(), 4);
    assert.equal(await el('header .jump').evaluate(a => a.href), home + '#archive');
    if (await el('.gallery img').count()) await el('.gallery img').evaluate(img => img.decode());
    for (const width of [320, 960]) {
      await page.setViewportSize({width, height:800});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' at ' + width);
    }
    const demo = el('.case-actions a[href*="demo-"]');
    if (await demo.count()) {
      await demo.click();
      await page.waitForURL(home + '#demo-*');
      const id = page.url().split('#')[1];
      await el('#' + id).waitFor();
      if (await el('#' + id).getAttribute('data-lab')) {
        assert.equal(await el('#' + id).getAttribute('aria-pressed'), 'true', id);
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log('All project dialogs, screenshots, permanent URLs and demo links passed.');
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    await check(page, 'http://127.0.0.1:' + server.address().port + prefix);
  } finally {
    await browser.close();
  }
}
main().catch(error => {
  console.error(error, errors);
  process.exitCode = 1;
}).finally(() => server.close());
