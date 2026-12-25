import { join } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { at, digest, read, save, workspace, rules } from './common.mjs';

export function build(work) {
  const { dir, run } = work;
  const src = join(dir, 'rules');
  const out = join(dir, 'box');
  mkdirSync(src);
  // Stage exactly five reviewed files. Never index the working directory or real home.
  for (const { id, doc } of rules()) writeFileSync(join(src, id + '.md'), doc + '\n');
  const config = join(dir, 'box.json');
  save(config, {
    grokHome: dir, output: out, agentId: 'reader', agents: ['reader'],
    autoRebuild: false, scopes: {
      files: { roots: [src] }, skills: { roots: [] },
      memory: { roots: [] }, transcripts: { roots: [] }
    }
  });
  run('box','build','--config',config);
  const pins = read(join(out,'pins.json')).scopes;
  assert.deepEqual(Object.keys(pins), ['files']);
  const { sha256, stateRoot } = pins.files;
  const image = join(out, 'files.v5');
  assert.equal(digest(readFileSync(image)), sha256);
  return { image, policy: join(out,'policy.json'), pin: { sha256, stateRoot } };
}

if (process.argv[1] === at('scripts','build.mjs')) {
  const { image, policy, pin } = build(workspace());
  mkdirSync(at('pack'), { recursive: true });
  copyFileSync(image, at('pack','rules.v5'));
  copyFileSync(policy, at('pack','policy.json'));
  save(at('pack','pin.json'), pin);
  console.log(pin);
}
