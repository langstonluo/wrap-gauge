import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, lstatSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const at = (...parts) => join(root, ...parts);
export const text = file => readFileSync(file, 'utf8');
export const read = file => JSON.parse(text(file));
export const save = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const ids = ['measure', 'opening', 'closing', 'tail', 'overflow'];
export const binary = name => at('node_modules', '@knolo', name, 'bin',
  name === 'cli' ? 'knolo.mjs' : 'knolo-' + name + '.mjs');

export function workspace() {
  mkdirSync(at('.work'), { recursive: true });
  const dir = mkdtempSync(at('.work', 'run-'));
  // A disposable home and an allowlist of environment variables for all child tools.
  const env = { HOME: dir, USERPROFILE: dir, GROK_HOME: dir, TMP: dir, TEMP: dir, TMPDIR: dir };
  for (const k of ['SystemRoot', 'WINDIR', 'PATH', 'LANG', 'LC_ALL']) {
    if (process.env[k]) env[k] = process.env[k];
  }
  function run(name, ...args) {
    return execFileSync(process.execPath, [binary(name), ...args], {
      cwd: dir, env, encoding: 'utf8', timeout: 30000, windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
  }
  return { dir, env, run };
}

export function rules() {
  return ids.map(id => {
    const file = at('rules', id + '.md');
    assert.ok(lstatSync(file).isFile());
    const doc = text(file).replaceAll('\r\n', '\n').trim();
    const rule = JSON.parse(doc.split('\n').at(-1).replace(/^Rule /, ''));
    assert.equal(rule.id, id);
    return { id, rule, doc };
  });
}
