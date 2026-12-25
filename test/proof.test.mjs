import assert from 'node:assert/strict';
import test from 'node:test';
import { join } from 'node:path';
import { at, read, save, workspace } from '../scripts/common.mjs';
import { bind, check, pin } from '../scripts/evidence.mjs';
import { audit, loadEvidence } from '../scripts/audit.mjs';

const index = loadEvidence();
const capture = read(at('fixtures','island.json'));
test('the five published chunks are the five rules used by the evaluator',()=>{
  assert.equal(Object.keys(index).length,5);
  const result = audit(capture,index);
  assert.deepEqual(result.findings.map(f=>f.id),['measure','tail']);
  assert.deepEqual(result.findings[0].intervals,[[332,392]]);
  assert.deepEqual(result.findings[1].intervals,[[256,287]]);
});
test('a valid receipt from a different rule cannot stand in for the right one',()=>{
  const { rule, objectId }=index.tail;
  const bundle=read(at('proof','tail.receipt.json'));
  bind(rule,objectId,bundle);
  assert.throws(()=>bind(index.measure.rule,index.measure.objectId,bundle),/Wrong query/);
  assert.throws(()=>bind(rule,index.measure.objectId,bundle),/Wrong evidence/);
});
test('wrong rule version prevents local adjudication',()=>{
  const other={...pin,stateRoot:'sha256-'+'0'.repeat(64)};
  assert.throws(()=>audit({...capture,pack:other},index),/Different rule release/);
});
test('replaying an altered result must fail verification',()=>{
  const work=workspace(), file=join(work.dir,'different.json');
  const b=read(at('proof','measure.receipt.json'));
  b.receipt.queryResult.hits[0].objectId = index.tail.objectId;
  save(file,b);
  assert.throws(()=>check(work,file,index.measure.rule,index.measure.objectId),
    e=>e.status>0 && String(e.stderr).includes('knolo'));
});
test('correct rule receipts alone cannot establish line geometry',()=>{
  const trusted=audit(capture,index);
  const changed=structuredClone(capture);
  changed.traces.original = changed.traces.balanced;
  const reassessed=audit(changed,index);
  assert.equal(reassessed.counts.original.flaggedWidths,0);
  assert.notEqual(reassessed.counts.original.flaggedWidths,trusted.counts.original.flaggedWidths);
});
