import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { at, read, workspace } from './common.mjs';
import { collect } from './evidence.mjs';
import { audit, loadEvidence } from './audit.mjs';

const work = workspace();
const out = join(work.dir,'new');
mkdirSync(out);
const expected = loadEvidence();
console.log('Mounting the local image via MCP. Issuing fresh query receipts.');
const index = await collect(work,out);
assert.deepEqual(index,expected);
const result = audit(read(at('fixtures','island.json')),index);
assert.deepEqual(result,read(at('fixtures','expected.json')));
console.log('All five object IDs and the layout decision match the public fixture.');
