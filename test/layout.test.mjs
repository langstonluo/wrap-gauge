import test from 'node:test';
import assert from 'node:assert/strict';
import { at, read } from '../scripts/common.mjs';
import makeGauge from '../src/layout.cjs';

const g = makeGauge(read(at('proof','index.json')));
const hits = (s,cuts,right=90) => g.inspect(g.prepare(s),100,cuts,right);
const ids = (...args) => hits(...args).map(i=>i.id);
const spans = s => g.prepare(s).groups.map(({ from,to })=>s.slice(from,to));
test('an opening quote belongs with the following content',()=>{
  assert.deepEqual(ids('读《春天》',[2]), ['opening']);
  assert.deepEqual(ids('读《春天》',[1]), []);
  assert.deepEqual(ids('未完《',[]), []);
});
test('closing marks after a wrap differ from punctuation at the start of the headline',()=>{
  assert.deepEqual(ids('河岸，晴天',[2]),['closing']);
  assert.deepEqual(ids('，晴天',[]),[]);
  assert.deepEqual(ids('今年。',[2]),['closing']);
});
test('measurements use longest suffix, visible spaces and case-sensitive units',()=>{
  assert.deepEqual(spans('2.5 m²，3.2 kg 和 10分钟，30\u00a0mL、6\u202fkm'),['2.5 m²','3.2 kg','10分钟','30\u00a0mL','6\u202fkm']);
  assert.deepEqual(spans('4 kmx 5 KG 3km/h'),['3km']);
  assert.deepEqual(ids('走 12 km 回家',[5]),['measure']);
  assert.deepEqual(ids('走 12 km 回家',[2]),[]);
  assert.deepEqual(ids('走 12 km 回家',[3,5,6]),['measure']);
  assert.deepEqual(ids('8分钟就到',[1]),['measure']);
});
test('tail with punctuation and Unicode variation selectors stays one grapheme',()=>{
  assert.deepEqual(ids('远行船。',[2]),['tail']);
  assert.deepEqual(ids('远行𠀀\u{E0100}！',[2]),['tail']);
  assert.deepEqual(ids('远行🌤️！',[2]),[]);
  assert.deepEqual(ids('远行OK',[2]),[]);
  assert.deepEqual(ids('船。',[]),[]);
});
test('a cut cannot divide an emoji, a combined accent or start on whitespace',()=>{
  for (const [s,c] of [['甲👩‍🚀乙',3],['ae\u0301b',2],['北 京',1],['海风',0],['旅行',2]]) {
    assert.throws(()=>hits(s,[c]), /geometry/);
  }
});
test('overflow tolerance includes exactly half a CSS pixel',()=>{
  assert.deepEqual(ids('手记',[],100.5),[]);
  assert.deepEqual(ids('手记',[],100.501),['overflow']);
  assert.throws(()=>hits('旅行',[],NaN),/geometry/);
});
test('only recognized quantities are wrapped and untrusted text is escaped',()=>{
  const input='<img onerror=x>12 km & 茶';
  const p=g.prepare(input);
  for(const m of g.modes) {
    assert.equal(g.slices(p,m).map(s=>s.text).join(''), input);
    assert.ok(!g.markup(p,m).includes('<img'));
  }
  assert.equal(g.markup(p,'joined'),'&lt;img onerror=x&gt;<span style="white-space:nowrap">12 km</span> &amp; 茶');
});
test('run length encoding keeps distinct extents, labels and gaps',()=>{
  const a=[];
  for(const [i,x] of [[10,9],[11,9],[12,10],[14,10]]) g.append(a,i,[1],x);
  assert.deepEqual(a,[[10,11,[1],9],[12,12,[1],10],[14,14,[1],10]]);
});
const trial = (original,joined) => ({version:1,text:'知，春天',low:100,high:102,traces:{original,joined}});
test('a lower failure count loses if it breaks a previously good width',()=>{
  const r=g.evaluate(trial([[100,101,[1],80],[102,102,[],95]],[[100,101,[],99],[102,102,[1],80]]));
  assert.equal(r.results.joined.bad,1);
  assert.equal(r.results.joined.newBad,1);
  assert.equal(r.winner,'original');
});
test('do not replace bad punctuation with new overflow even at the same width',()=>{
  const r=g.evaluate(trial([[100,102,[1],79]],[[100,102,[],101]]));
  assert.equal(r.results.joined.bad,1);
  assert.equal(r.results.joined.newBad,0);
  assert.equal(r.results.joined.addedOverflow,true);
  assert.equal(r.winner,'original');
});
test('missing, overlapping and reordered data is rejected',()=>{
  for (const entries of [[[100,101,[],70]],[[101,102,[],89]],[[100,101,[],77],[101,102,[],73]],
      [[100,102,[3,1],78]], [[100,102,[1,1],78]]]) {
    assert.throws(()=>g.evaluate(trial(entries,[])));
  }
  assert.throws(()=>g.prepare(' '));
  assert.throws(()=>g.prepare('a\nb'));
  assert.throws(()=>g.evaluate({version:1,low:100,high:109,traces:{}}));
});
test('real browser fixture passes both edges yet fails inside',()=>{
  const x=g.evaluate(read(at('fixtures','island.json')));
  const {original,strict,joined,balanced}=x.results;
  assert.equal(original.rows.length,241);
  assert.deepEqual(original.rows[0].issues,[]);
  assert.deepEqual(original.rows.at(-1).issues,[]);
  assert.deepEqual(original.ranges,[[256,287],[332,392]]);
  assert.equal(original.rows[120].issues[0].id,'measure');
  assert.equal(original.bad,93);
  assert.equal(strict.bad,93);
  assert.equal(joined.bad,32);
  assert.equal(balanced.bad,0);
  assert.equal(x.winner,'balanced');
  assert.equal(x.focus,360);
});
