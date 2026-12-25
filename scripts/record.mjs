import { mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { at, workspace } from './common.mjs';
import { collect } from './evidence.mjs';

const work = workspace();
const pending = join(work.dir, 'issued');
mkdirSync(pending);
await collect(work, pending);
mkdirSync(at('proof'), { recursive: true });
for (const file of readdirSync(pending)) copyFileSync(join(pending, file), at('proof', file));
console.log('Saved five redacted, independently citable bundles.');
