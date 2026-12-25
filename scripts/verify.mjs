import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { at, read, text, workspace } from './common.mjs';
import { pack, pin, check } from './evidence.mjs';
import { audit, loadEvidence } from './audit.mjs';
import { page } from './site.mjs';
import { build } from './build.mjs';

const work = workspace();
const index = loadEvidence();
const rebuilt = build(work);
assert.deepEqual(rebuilt.pin, pin);
assert.ok(readFileSync(rebuilt.image).equals(readFileSync(pack)));
assert.deepEqual(read(rebuilt.policy), read(at('pack','policy.json')));
assert.equal(text(at('index.html')).replaceAll('\r\n','\n'), page(), 'Rebuild the page with npm run site');
console.log('Rebuilt the same image and browser tool.');
for (const [id,{ rule, objectId }] of Object.entries(index)) {
  const result = check(work, at('proof',id+'.receipt.json'),rule,objectId);
  for (const key of ['verify','cite']) assert.deepEqual(result[key],read(at('proof',id+'.'+key+'.json')));
  console.log(id, result.verify.decision, result.cite.bundleSha256);
}
const sample = audit(read(at('fixtures','island.json')),index);
assert.deepEqual(sample,read(at('fixtures','expected.json')));
console.log('Widths to review:',sample.counts.original.flaggedWidths,'of',sample.widths,
  '->',sample.counts[sample.winner].flaggedWidths,'using',sample.winner);
