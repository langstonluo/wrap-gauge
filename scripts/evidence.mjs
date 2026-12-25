import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { at, digest, read, rules, save } from './common.mjs';
import { mount } from './mount.mjs';

export const pack = at('pack', 'rules.v5');
export const pin = read(at('pack', 'pin.json'));

export function bind(rule, objectId, bundle) {
  const { receipt } = bundle;
  assert.equal(bundle.pack.byteSha256, pin.sha256);
  assert.equal(bundle.pack.stateRoot, pin.stateRoot);
  assert.equal(receipt.imageId, 'wrap');
  assert.equal(receipt.query, rule.query, 'Wrong query for ' + rule.id);
  assert.equal(receipt.match, 'all');
  assert.equal(receipt.hitCount, 1);
  assert.deepEqual(receipt.queryResult.hits, [{ objectId, kind: 'chunk' }], 'Wrong evidence object');
}

export function check(work, file, rule, objectId) {
  const bundle = read(file);
  const command = op => JSON.parse(work.run('cli', 'receipt', op, file, '--pack', pack));
  const verify = command('verify');
  assert.equal(verify.ok, true);
  assert.equal(verify.decision, 'allow');
  assert.equal(verify.integrity, 'record-and-replay');
  assert.equal(verify.receiptId, bundle.receipt.receiptId);
  assert.equal(verify.redactedCaller, true);
  const cite = command('cite');
  assert.equal(cite.bundleSha256, 'sha256-' + digest(readFileSync(file)));
  assert.deepEqual(cite.pack, bundle.pack);
  // A perfectly valid receipt for a different check is still the wrong evidence.
  bind(rule, objectId, bundle);
  return { verify, cite };
}

export async function collect(work, output) {
  const index = {};
  await mount(work, async ({ tool, config }) => {
    for (const { rule, doc, id } of rules()) {
      const result = await tool('knolo_search', { imageIds: ['wrap'], query: rule.query });
      assert.equal(result.hits.length, 1, 'Rule has no unique hit for ' + id);
      const [{ imageId, objectId, stateRoot, receiptId, match }] = result.hits;
      assert.equal(match, 'all', id);
      assert.equal(stateRoot, pin.stateRoot);
      const { content } = await tool('knolo_get', { imageId, objectId, stateRoot });
      assert.equal(content.split('\n')[0], 'source: rules/' + id + '.md');
      assert.equal(content.slice(content.indexOf('\n\n') + 2).trim(), doc);
      const loaded = JSON.parse(content.trim().split('\nRule ').at(-1));
      assert.deepEqual(loaded, rule);
      // Stdout mode also works on file systems without hard links.
      const exported = work.run('cli','receipt','export',receiptId,'--config',config,'--redact');
      const file = join(output, id + '.receipt.json');
      writeFileSync(file, exported + '\n', { flag: 'wx' });
      const resultFiles = check(work, file, loaded, objectId);
      save(join(output,id + '.verify.json'), resultFiles.verify);
      save(join(output,id + '.cite.json'), resultFiles.cite);
      index[id] = { rule: loaded, objectId };
      console.log('  ' + id + '  ' + receiptId + '  ' + resultFiles.verify.integrity);
    }
  });
  save(join(output,'index.json'), index);
  return index;
}
