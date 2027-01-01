import { chromiumOptions } from './ui-helpers.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = new URL(process.env.PECULE_E2E_BASE_URL || 'http://127.0.0.1:3001').origin;
const output = 'outputs/mobile-navigation';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(chromiumOptions);
const report = { origin, personalAccounts: false, checks: [] };
try {
  for (const width of [320, 390, 600, 1440]) for (const theme of ['light', 'dark']) {
    const mobile = width <= 760;
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', locale: 'fr-FR' });
    await context.addInitScript(value => localStorage.setItem('pecule-theme', value), theme);
    if (process.env.PECULE_E2E_NODE_TRANSPORT === '1') await context.route(`${origin}/**`, async route => {
      const request = route.request();
      const response = await fetch(request.url(), { method: request.method(), headers: request.headers(), body: request.postDataBuffer() || undefined, redirect: 'manual' });
      const headers = Object.fromEntries(response.headers);
      for (const name of ['content-encoding', 'content-length', 'transfer-encoding']) delete headers[name];
      const cookies = response.headers.getSetCookie();
      if (cookies.length) headers['set-cookie'] = cookies.join('\n');
      await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
    });
    const page = await context.newPage(), errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.method() === 'PUT' && request.url().endsWith('/api/budget')) writes.push(request.url()); });
    await page.goto(origin);
    await page.locator('.clarte-dashboard').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const prefix = `${width}-${theme}`;
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (mobile) {
      const nav = page.getByRole('navigation', { name: 'Navigation mobile' });
      assert.deepEqual(await nav.getByRole('button').allTextContents(), ['Accueil', 'Opérations', 'Budget', 'Épargne']);
      const boxes = await nav.getByRole('button').evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width, height: r.height }; }));
      assert(boxes.every(box => Math.abs(box.top - boxes[0].top) < 1 && box.width >= 44 && box.height >= 44), 'Four usable targets must fit on one row.');
      const dock = await page.locator('.mobile-dock').boundingBox(), add = await page.locator('.mobile-add').boundingBox(), group = await nav.boundingBox();
      assert(group.x + group.width < add.x && dock.y + dock.height <= 900 - 8, "the bar sits low, 8 px from the bottom (PR 47 and 48)");
      const dockElement = page.locator('.mobile-dock');
      const scrollTo = async y => { await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y); };
      // The default home is short: give the page room to scroll, whatever it holds.
      await page.addStyleTag({ content: '#main-content { min-height: 2400px; }' });
      await scrollTo(350);
      await page.waitForFunction(() => document.querySelector('.mobile-dock').dataset.compact === 'true');
      const compact = await dockElement.boundingBox();
      assert(compact.height < dock.height && compact.width < dock.width, 'Scrolling down must reduce both height and width.');
      assert.deepEqual(await nav.getByRole('button').allTextContents(), ['Accueil', 'Opérations', 'Budget', 'Épargne']);
      assert(await nav.getByRole('button').evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().height >= 44 && node.getBoundingClientRect().width >= 44)));
      await page.screenshot({ path: `${output}/${prefix}-compact.png` });
      await scrollTo(352);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await scrollTo(350);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await dockElement.getAttribute('data-compact'), 'true', 'Tiny reversals must not make the dock flicker.');
      await scrollTo(320);
      await page.waitForFunction(() => document.querySelector('.mobile-dock').dataset.compact === 'false');
      assert.equal((await dockElement.boundingBox()).height, dock.height, 'Scrolling up restores the full navigation.');
      await scrollTo(700);
      await page.waitForFunction(() => document.querySelector('.mobile-dock').dataset.compact === 'true');
      await page.keyboard.press('Tab');
      await nav.getByRole('button', { name: 'Accueil', exact: true }).focus();
      assert.equal((await dockElement.boundingBox()).height, dock.height, 'Keyboard focus exposes every label.');
      await page.evaluate(() => document.activeElement.blur());
      await scrollTo(0);
      await page.waitForFunction(() => document.querySelector('.mobile-dock').dataset.compact === 'false');
      // The home in tiles (PR 33 and 36): accounts first, amounts hidden and shown again with the eye.
      await page.locator('.home-tile-accounts').waitFor();
      const hero = page.locator('.home-hero');
      const amount = await hero.innerText();
      await page.locator('.clarte-header-actions').getByRole('button', { name: 'Masquer les montants' }).click();
      assert((await hero.innerText()).includes('••••'));
      await page.locator('.clarte-header-actions').getByRole('button', { name: 'Afficher les montants' }).click();
      assert.equal(await hero.innerText(), amount);
      await page.screenshot({ path: `${output}/${prefix}-home.png`, fullPage: true });
      // The four destinations of the bottom bar; Budget holds Équilibre and Récurrences.
      for (const name of ['Budget', 'Épargne', 'Opérations', 'Accueil']) {
        await nav.getByRole('button', { name, exact: true }).click();
        assert.equal(await nav.getByRole('button', { name, exact: true }).getAttribute('aria-current'), 'page');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (name === 'Budget') {
          await page.getByRole('navigation', { name: 'Budget' }).getByRole('button', { name: 'Récurrences' }).click();
          await page.locator('#main-content h1').filter({ hasText: 'Récurrences' }).waitFor();
        }
      }
      await page.locator('.mobile-add').click();
      await page.getByRole('dialog').getByRole('heading', { name: /Ajouter une opération/ }).waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      assert(await page.locator('.mobile-add').evaluate(node => node === document.activeElement));
    } else {
      assert.equal(await page.locator('.mobile-dock').isVisible(), false);
      assert.equal(await page.locator('.home-hero').isVisible(), true);
      assert.equal(await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button').count(), 6);
      await page.screenshot({ path: `${output}/${prefix}-home.png`, fullPage: true });
    }
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    report.checks.push({ width, theme, status: 'passed', serverWrites: 0 });
    await context.close();
    console.log(`PASS ${prefix}: ${mobile ? 'four destinations, directional scroll, separate add, focus back on +, home tiles and privacy' : 'desktop layout preserved'}`);
  }
  report.status = 'passed';
} catch (error) { report.status = 'failed'; report.error = error.message; throw error; }
finally { await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2)); await browser.close(); }
