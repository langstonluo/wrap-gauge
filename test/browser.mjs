// Optional remeasurement with a locally installed Chrome or Edge and a fresh profile.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { at, read, workspace } from '../scripts/common.mjs';
import { loadEvidence, audit } from '../scripts/audit.mjs';

const channel = process.argv[2] ?? 'chrome';
assert.ok(['chrome','msedge'].includes(channel));
const work = workspace();
const browser = await chromium.launch({ headless:true, channel });
const index = loadEvidence();
const network = [], errors = [];
const pageUrl = pathToFileURL(at('index.html')).href;
const file = join(work.dir,'measured.json');
try {
  for (const [width,height,locale] of [[1360,1000,'en-US'],[390,844,'zh-CN'],[320,700,'en-US']]) {
    const ctx = await browser.newContext({ viewport:{ width,height }, locale, offline:true });
    const page = await ctx.newPage();
    page.on('request', r => { if (r.url() !== pageUrl) network.push(r.url()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pageUrl);
    const ready = () => page.locator('#proof[aria-busy="false"]').waitFor({ timeout:12000 });
    await ready();
    const button = id => page.locator('#' + id);
    const checkWidth = async () => {
      const size = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(size <= width + 1, 'Page too wide at ' + width + ' (' + size + ')');
    };
    await checkWidth();
    const initial = await button('copy').inputValue();
    assert.equal(initial, read(at('fixtures','island.json')).text);
    const [download] = await Promise.all([page.waitForEvent('download'),button('save').click()]);
    await download.saveAs(file);
    const capture = read(file);
    const result = audit(capture,index);
    assert.equal(result.widths,241);
    assert.equal(await button('count1').innerText(),result.counts.original.flaggedWidths + ' / 241');
    assert.equal(await button('count2').innerText(),result.counts[result.winner].flaggedWidths + ' / 241');
    assert.equal(result.counts[result.winner].newlyFlagged,0);
    console.log(channel, browser.version(), width, locale, result.winner,
      result.counts.original.flaggedWidths, '->',result.counts[result.winner].flaggedWidths);
    for (const input of [240,311,360,480]) {
      await button('where').fill(String(input));
      await button('where').press('Enter');
      assert.equal(await button('slider').inputValue(),String(input));
      assert.equal(await page.locator('#before .specimen').textContent(),initial);
      assert.equal(await page.locator('#after .specimen').textContent(),initial);
      await checkWidth();
    }
    await button('slider').press('ArrowLeft');
    assert.equal(await button('where').inputValue(),'479');
    await button('locale').click();
    assert.equal(await page.locator('html').getAttribute('lang'), locale==='zh-CN' ? 'en':'zh-Hans');
    await checkWidth();
    for (const value of ['1','2','3','4']) {
      await button('example').selectOption(value);
      await ready();
      await checkWidth();
      const text = await button('copy').inputValue();
      assert.equal(await page.locator('#after .specimen').textContent(),text);
    }
    await button('size').selectOption('44');
    await ready();
    await button('font').selectOption('sans');
    await ready();
    await button('low').selectOption('520');
    await ready();
    await checkWidth();
    await button('clear').click();
    assert.equal(await button('warning').isVisible(),true);
    const special = '🍐 与 36 mL <b>果汁</b> & e\u0301';
    await button('copy').fill(special);
    await button('copy').press('Enter');
    await ready();
    assert.equal(await page.locator('#before .specimen').textContent(),special);
    assert.equal(await page.locator('.specimen b').count(),0);
    await button('snippet').click();
    assert.ok((await button('html').inputValue()).includes('&lt;b&gt;'));
    await checkWidth();
    await ctx.close();
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  console.log('The offline browser round trip passed. No external requests.');
} finally {
  await browser.close();
}
