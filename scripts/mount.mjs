import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { at, binary, read, save } from './common.mjs';

// One local JSON-RPC stdio session. No host configuration, network or model.
export async function mount(work, task) {
  const { dir, env } = work;
  const config = join(dir, 'mount.json');
  const auditDir = join(dir, 'audit');
  mkdirSync(auditDir);
  save(config, {
    agentId: 'reader', sessionId: 'wrap-gauge', auditDir, maxExcerptBytes: 8192,
    mounts: [{ id: 'wrap', path: at('pack','rules.v5'), ...read(at('pack','pin.json')),
      policyPath: at('pack','policy.json'), agents: ['reader'], principal: 'box:reader' }]
  });
  const child = spawn(process.execPath, [binary('mcp'), '--config', config], {
    cwd: dir, env, stdio: ['pipe','pipe','pipe'], windowsHide: true
  });
  const closed = once(child, 'close');
  let error = '', seq = 0;
  child.stderr.setEncoding('utf8').on('data', s => { error += s; });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
  const timer = setTimeout(() => child.kill(), 30000);
  function send(message) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
  }
  async function call(method, params) {
    const id = ++seq;
    send({ id, method, params });
    for (;;) {
      const line = await lines.next();
      if (line.done) throw new Error('MCP closed before reply. ' + error);
      const reply = JSON.parse(line.value);
      if (reply.id !== id) continue;
      if (reply.error) throw new Error(JSON.stringify(reply.error));
      return reply.result;
    }
  }
  async function tool(name, args) {
    const result = await call('tools/call', { name, arguments: args });
    if (result.isError) throw new Error(JSON.stringify(result.content));
    return result.structuredContent ?? JSON.parse(result.content[0].text);
  }
  try {
    await call('initialize', { protocolVersion: '2025-11-25', capabilities: {},
      clientInfo: { name: 'wrap-gauge', version: '1.0.0' } });
    send({ method: 'notifications/initialized' });
    return await task({ tool, config, auditDir });
  } finally {
    child.stdin.end();
    const [code] = await closed;
    clearTimeout(timer);
    if (code !== 0) throw new Error('MCP exit ' + code + ' ' + error);
  }
}
