import { at, read, text, ids } from './common.mjs';
import { writeFileSync } from 'node:fs';

export function page() {
  const index = read(at('proof','index.json'));
  const pin = read(at('pack','pin.json'));
  const records = {};
  for (const id of ids) {
    const { query, receiptId } = read(at('proof',id+'.receipt.json')).receipt;
    const { bundleSha256 } = read(at('proof',id+'.cite.json'));
    records[id] = { query, receiptId, bundleSha256 };
  }
  const data = JSON.stringify({ index, pin, records }).replaceAll('<','\\u003c');
  const src = filename => text(at('src',filename)).replaceAll('\r\n','\n');
  return src('page.html')
    .replace('/* STYLE */', () => src('page.css'))
    .replace('/* ENGINE */', () => src('layout.cjs'))
    .replace('/* EVIDENCE */', () => 'const bundle = ' + data + ';')
    .replace('/* INTERFACE */', () => src('browser.js'));
}
if (process.argv[1] === at('scripts','site.mjs')) writeFileSync(at('index.html'), page());
