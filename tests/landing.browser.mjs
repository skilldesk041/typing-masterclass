import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const errors = [];
const s = await createServer({
  server: { host: '127.0.0.1', port: 5192, strictPort: true },
});
await s.listen();
const b = await chromium.launch();
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('https://**/*', (r) => r.abort());
  await p.goto('http://127.0.0.1:5192', { waitUntil: 'commit' });
  await p.waitForSelector('.zt h1', { timeout: 90000 });
  for (const width of [1440, 390, 320, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    await p.waitForTimeout(300);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    if (width === 390) {
      await p.getByLabel('Open navigation menu').click();
      await p.getByLabel('Close navigation menu').click();
    }
    assert.deepEqual(await p.locator('.zt *').evaluateAll(elements=>elements.filter(x=>x.getBoundingClientRect().right>innerWidth+2).map(x=>x.tagName+' '+x.className)),[])
    console.log(
      width,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.querySelector('h1').innerText,
        ...Array.from(document.querySelectorAll('*'))
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 2)
          .slice(0, 4)
          .map((e) => e.className),
      ]),
    );
    if (width === 1440 || width === 390)
      await p.screenshot({
        path: (process.argv[2] || '../after') + width + '.png',
        fullPage: true,
      });
  }
  for (const value of ['30', '60', '15']) {
    await p.locator('#test select').selectOption(value);
    assert.match(
      await p.locator('#test strong').innerText(),
      new RegExp(value + 's left'),
    );
  }
  assert.equal(await p.locator('link[rel="canonical"]').count(), 1);
  assert.equal(await p.locator('meta[name="description"]').count(), 1);
  await p.locator('.zt-input input').fill('Typx');
  await p
    .getByText('Practice Again', { exact: true })
    .waitFor({ timeout: 20000 });
  assert.match(await p.locator('#test').innerText(), /3 correct · 1 incorrect/);
  assert.match(await p.locator('#test strong').innerText(), /75%/);
  await p.getByText('Practice Again', { exact: true }).click();
  await p.locator('summary').last().click();
  await p.locator('.navbar-desktop .theme-toggle').click();
  console.log(
    await p.evaluate(() => [
      document.documentElement.dataset.theme,
      document.querySelectorAll('details[open]').length,
      document.querySelectorAll('link[rel=canonical]').length,
      document.querySelectorAll('meta[name=description]').length,
    ]),
  );
  if (process.env.AXE_PATH) {
    await p.addScriptTag({ path: process.env.AXE_PATH });
    console.log(
      JSON.stringify(
        await p.evaluate(async () =>
          (await window.axe.run()).violations.map((x) => [
            x.id,
            x.nodes[0].target,
          ]),
        ),
      ),
    );
  }
  await p.locator('#app button').click();
  await p.waitForURL('**/download');
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await s.close();
}
