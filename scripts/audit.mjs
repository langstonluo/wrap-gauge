import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { mountKnowledgeImageV5, verifyKnowledgeImageV5 } from '@knolo/core';
import { at, read, digest, rules } from './common.mjs';
import { pack, pin } from './evidence.mjs';
import makeGauge from '../src/layout.cjs';

export function loadEvidence() {
  const bytes = readFileSync(pack);
  assert.equal(digest(bytes), pin.sha256, 'Unexpected image bytes');
  assert.equal(verifyKnowledgeImageV5(bytes).valid, true);
  const image = mountKnowledgeImageV5(bytes);
  assert.equal(image.stateRoot, pin.stateRoot);
  const index = {};
  const sources = rules();
  assert.equal(image.objects.length, sources.length);
  for (const { id, doc } of sources) {
    const hits = image.objects.filter(o => o.meta.path === 'rules/' + id + '.md');
    assert.equal(hits.length, 1);
    const [hit] = hits;
    assert.equal(hit.kind, 'chunk');
    const content = new TextDecoder('utf-8',{ fatal: true }).decode(hit.bytes);
    assert.equal(content.slice(content.indexOf('\n\n')+2).trim(), doc);
    const rule = JSON.parse(content.trim().split('\nRule ').at(-1));
    assert.equal(rule.id, id);
    index[id] = { rule, objectId: hit.id };
  }
  assert.deepEqual(index, read(at('proof','index.json')));
  return index;
}

export function audit(capture, index) {
  assert.deepEqual(capture.pack, pin, 'Different rule release');
  const gauge = makeGauge(index);
  const { results, winner, focus } = gauge.evaluate(capture);
  const original = results.original;
  const findings = [];
  for (const [id, { objectId }] of Object.entries(index)) {
    const intervals = gauge.intervals(original.rows, r => r.issues.some(f => f.id === id));
    if (!intervals.length) continue;
    const { bundleSha256 } = read(at('proof',id+'.cite.json'));
    findings.push({ id, intervals, objectId, bundleSha256 });
  }
  const counts = Object.fromEntries(Object.entries(results).map(([mode, s]) =>
    [mode,{ flaggedWidths:s.bad, newlyFlagged:s.newBad, addedOverflow:s.addedOverflow }]));
  return { widths:original.rows.length, findings, counts, winner, focus };
}

if (process.argv[1] === at('scripts','audit.mjs')) {
  const input = process.argv[2] ? resolve(process.argv[2]) : at('fixtures','island.json');
  const result = audit(read(input),loadEvidence());
  // Only positions and reference ids are printed. The headline stays in the input.
  console.log(JSON.stringify(result, null, 2));
}
