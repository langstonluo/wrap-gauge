'use strict';
const gauge = makeGauge(bundle.index);
const $ = id => document.getElementById(id);
const words = {
  local:['离线运行','Offline'],print:['打印校样','Print proof'],headline:['中英混排断行检查','Check Chinese line breaks'],
  examples:['选择示例','Choose example'],text:['待检查的标题','Headline to check'],clear:['清空','Clear'],
  scan:['重新检查','Check'],typeface:['字体','Type'],size:['字号','Size'],range:['栏宽','Column'],
  source:['原稿断行','Wrapping'],serif:['宋体','Serif'],sans:['黑体','Sans'],normal:['常规','Normal'],
  anywhere:['任意位置','Anywhere'],before:['原稿','Original'],after:['建议排法','Proposed'],
  decrease:['减少一像素','One pixel narrower'],increase:['增加一像素','One pixel wider'],width:['当前栏宽','Current width'],
  jump:['下一个问题区间','Next problem range'],bad:['需要复核','Review'],ok:['通过','Clear'],
  diagnosis:['原稿的问题区间','Where the original breaks'],solution:['修订说明','What to change'],
  snippet:['查看排版代码','Show markup'],save:['下载测量记录','Save measurements'],
  html:['可复制的 HTML','Copyable HTML'],clipboard:['复制代码','Copy HTML'],copied:['已复制','Copied'],
  why:['检查方法与可验证依据','Measurement details and evidence'],
  limitations:['本工具按简体中文标题的五条编辑约定检查横排文字。每次用本机浏览器实际排版，逐像素读取字形的行位置。数值匹配只覆盖规则表列出的单位。英文单词断开、任意语言的语义、标点用法及分数格式需人工复核。','This house style covers five checks for horizontal Simplified Chinese headlines. The browser measures grapheme positions at each integer column width. Only listed units are recognized. Review English word breaks, meaning, punctuation usage and fractions separately.'],
  private:['输入内容不离开本页。测量记录含原文和行位置，请自行保管。下方的查询凭据只含公开规则。','Text stays on this page. Downloads contain the headline and line positions. Keep them private. The receipts below cover public rules only.'],
  boundary:['本页内置已从本地 Knolo 知识包读取的规则。凭据可用配套脚本离线重放，只核对取回的规则。浏览器、设备和字体变化会改变换行。','The tool embeds rules retrieved from a local Knolo image. The accompanying scripts replay the receipts offline to check rule retrieval. Measurements depend on the device, fonts and browser.'],
  project:['GitHub 源码与样单','Source and sample on GitHub'],
  footer:['仅在本机排版，文字不会上传','Local layout. No text is uploaded.'],
  initial:['保留原稿','Keep original'],strict:['严格断行','Strict wrapping'],joined:['严格断行，数值与单位同行','Strict wrapping + joined units'],
  balanced:['数值与单位同行，均衡行长','Joined units + balanced lines'],
  infoOriginal:['未找到能稳妥减少问题的排法。可换个说法或减小字号后重新测量。','No tested change safely improved the result. Try a shorter headline or a smaller size.'],
  infoPass:['在当前字体、字号和宽度范围内，原稿通过五项检查，建议保留。','The original clears the five checks at the measured widths and type settings. Keep it.'],
  infoStrict:['把标题的 line-break 设为 strict，限制中文标点附近的换行。','Set line-break to strict to constrain breaks around Chinese punctuation.'],
  infoJoined:['启用严格断行，并用 nowrap 把识别出的数值与单位保留在同一行。','Use strict line breaking and keep each recognized quantity together with its unit using nowrap.'],
  infoBalanced:['用严格断行保护标点，数值与单位保持同行，再用 text-wrap: balance 均衡行长。','Use strict breaks, keep measurements intact and balance the lines with text-wrap: balance.'],
  busy:['正在测量…','Measuring…'],ready:['已测 241 个栏宽','241 widths measured'],demo:['使用示例','Examples'],
  empty:['请先输入一行标题。','Enter a headline first.'],unsupported:['此浏览器无法测量字形，请使用新版 Chrome、Edge 或 Safari。','Grapheme measurements require a recent Chrome, Edge or Safari browser.'],
  note:['拖动蓝线或用方向键逐像素查看。','Drag the blue line or use arrow keys to step by one pixel.'],
  fallback:['代码已选中，请手动复制','Selected. Copy manually.'],lineclear:['未发现断行问题','No flags at this width'],
  clean:['该范围内没有新增问题。','No previously clear width was lost.'],
  ids:['内置规则包','Bundled rule image'],units:['匹配的单位','Recognized units'],line:['行','line'],
  review:['已选区间','Selected range'],scale:['缩放','Scale']
};
const examples = [
  ['海岛步道','Island walk','日落之前，沿海岸走 12 km 去看灯塔。','normal'],
  ['书店夜读','Bookshop','周六夜读《月光来信》，欢迎带一位朋友。','anywhere'],
  ['手冲咖啡','Coffee lab','单人份咖啡，先注入 36 mL 热水再等 30 秒。','normal'],
  ['展览标题','Exhibition','风穿过庭院，落在一张白纸上。','normal'],
  ['长单词','Long word','一封寄给 TheUnusuallyLongBookshopByTheSea 的信。','anywhere']
];
let lang = /^zh/i.test(navigator.language) ? 0 : 1;
let current = null, width = 320, runId = 0, pending, composing = false;
const say = (zh,en) => lang ? en : zh;
const w = key => words[key][lang];
const label = id => gauge.rule[id][lang ? 'en' : 'zh'];
function el(tag, cls, content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (content !== undefined) n.textContent = content;
  return n;
}
function localize() {
  document.documentElement.lang = say('zh-Hans','en');
  document.title = say('折行尺 · 中英混排断行检查','Wrap Gauge · Chinese headline proof');
  $('locale').textContent = say('English','中文');
  $('locale').lang = say('en','zh-Hans');
  for (const n of document.querySelectorAll('[data-label]')) n.textContent = w(n.dataset.label);
  for (const n of document.querySelectorAll('[data-aria]')) n.setAttribute('aria-label', w(n.dataset.aria));
  $('clear').title = w('clear');
  $('copy').placeholder = w('text');
  const selected = $('example').value;
  $('example').replaceChildren(new Option(w('demo'),''), ...examples.map((e,i) => new Option(e[lang],i)));
  $('example').value = selected;
  $('receipts').replaceChildren(el('div','',w('units') + ' — ' + gauge.rule.measure.units.join(' · ')),
    el('div','', w('ids') + ' SHA-256  ' + bundle.pin.sha256));
  for (const [id, proof] of Object.entries(bundle.records)) {
    const block = el('div');
    block.append(el('b','', label(id) + ' · '), document.createTextNode(proof.query + ' · ' + proof.receiptId),
      el('br'),el('code','',proof.bundleSha256));
    $('receipts').append(block);
  }
}

function specimen(p, variant, settings, px) {
  const block = el('div','specimen ' + settings.font);
  block.lang = 'zh-Hans';
  block.style.cssText = gauge.style(variant, settings.input);
  block.style.width = px + 'px';
  block.style.fontSize = settings.size + 'px';
  const nodes = [];
  for (const part of gauge.slices(p,variant)) {
    const n = document.createTextNode(part.text);
    if (part.keep) {
      const span = el('span');
      span.style.whiteSpace = 'nowrap';
      span.append(n);
      block.append(span);
    } else block.append(n);
    nodes.push({ start: part.start, node:n });
  }
  return { block, nodes };
}

// Range offsets are UTF-16. Move intact graphemes through the text nodes in order.
function measure({ block, nodes }, p, detail = false) {
  const rect = block.getBoundingClientRect();
  const range = document.createRange();
  const cuts = [], boxes = [];
  let rowY, right = 0, part = 0;
  for (const g of p.glyphs) {
    while (part + 1 < nodes.length && g.from >= nodes[part+1].start) part++;
    const { node, start } = nodes[part];
    range.setStart(node, g.from-start);
    range.setEnd(node, g.to-start);
    const box = range.getBoundingClientRect();
    const center = (box.top + box.bottom)/2;
    // Font fallback may shift glyph bounds within a shared line box.
    if (rowY !== undefined && center-rowY > parseFloat(block.style.fontSize)*.8) {
      cuts.push(g.from);
      rowY = center;
    }
    if (rowY === undefined) rowY = center;
    right = Math.max(right,box.right-rect.left);
    if (detail) boxes.push({ ...g, left:box.left-rect.left, top:box.top-rect.top,
      width:box.width, height:box.height });
  }
  return { cuts, right, boxes, height:rect.height };
}

function settingsNow() {
  const low = Number($('low').value);
  const text = $('copy').value.replace(/[\t\r\n ]+/g,' ').trim();
  return { version:1, text, low, high:low+240, size:Number($('size').value),
    font:$('font').value, input:$('base').value, traces:{} };
}
const nextFrame = () => new Promise(done => requestAnimationFrame(done));

async function scan() {
  clearTimeout(pending);
  const myRun = ++runId;
  current = null;
  const settings = settingsNow();
  $('proof').hidden = false;
  $('warning').hidden = true;
  $('proof').setAttribute('aria-busy','true');
  $('proof').inert = true;
  $('print').disabled = true;
  $('codebox').open = false;
  $('html').value = '';
  $('feedback').textContent = w('busy');
  try {
    if (!settings.text) throw new Error(w('empty'));
    if (!Intl.Segmenter || !CSS.supports('line-break','anywhere')) throw new Error(w('unsupported'));
    const p = gauge.prepare(settings.text);
    await document.fonts.ready;
    if (myRun !== runId) return;
    const traces = settings.traces;
    const modes = gauge.modes.filter(m => (m !== 'balanced' || CSS.supports('text-wrap','balance'))
      && (m !== 'joined' || p.groups.length));
    for (const m of modes) traces[m] = [];
    // Batch writes before reads. Each tested width is a real text layout.
    const batch = p.glyphs.length > 65 ? 12 : 32;
    let budget = performance.now();
    for (let x = settings.low; x <= settings.high; x += batch) {
      if (myRun !== runId) return;
      const runs = [];
      for (const mode of modes) {
        for (let i=x; i<=Math.min(settings.high,x+batch-1); i++) {
          runs.push({ mode, i, view:specimen(p,mode,settings,i) });
        }
      }
      $('lab').replaceChildren(...runs.map(r => r.view.block));
      for (const r of runs) {
        const { cuts, right } = measure(r.view,p);
        gauge.append(traces[r.mode],r.i,cuts,right);
      }
      $('lab').replaceChildren();
      if (performance.now()-budget > 36) {
        $('feedback').textContent = w('busy')+' '+Math.min(x+batch-settings.low,241)+'/241';
        await nextFrame();
        budget = performance.now();
      }
    }
    if (myRun !== runId) return;
    current = { ...gauge.evaluate(settings), settings };
    width = current.focus;
    $('proof').setAttribute('aria-busy','false');
    $('proof').inert = false;
    $('print').disabled = false;
    render();
  } catch (e) {
    if (myRun !== runId) return;
    current = null;
    $('proof').hidden = true;
    $('lab').replaceChildren();
    $('warning').hidden = false;
    $('warning').textContent = e.message;
    $('feedback').textContent = '';
  }
}

function preview(id, variant, row) {
  const { p, settings } = current;
  const frame = $(id);
  const swatch = el('div','swatch');
  const view = specimen(p,variant,settings,width);
  swatch.append(view.block);
  frame.replaceChildren(swatch);
  const layout = measure(view,p,true);
  const available = Math.max(1,frame.parentElement.clientWidth - 32);
  const full = Math.max(width,Math.ceil(layout.right));
  const scale = Math.min(1, available / full);
  frame.style.width = full * scale + 'px';
  frame.style.height = layout.height * scale + 'px';
  swatch.style.width = width + 'px';
  swatch.style.transform = 'scale(' + scale + ')';
  const info = $(id + 'info');
  info.replaceChildren();
  for (const glyph of layout.boxes) {
    const hot = row.issues.some(f => f.id === 'overflow'
      ? glyph.left + glyph.width > width + gauge.rule.overflow.tolerance
      : f.from <= glyph.from && f.to >= glyph.to);
    if (!hot) continue;
    const marker = el('span','mark');
    for (const key of ['left','top','width','height']) marker.style[key] = glyph[key] + 'px';
    swatch.append(marker);
  }
  if (!row.issues.length) info.append(el('span','pass','✓ ' + w('lineclear')));
  for (const issue of row.issues) {
    const value = issue.id === 'overflow' ? '+'+issue.over.toFixed(1)+' px' :
      '「'+p.text.slice(issue.from,issue.to)+'」';
    info.append(el('span','fail', label(issue.id)+' '+value));
  }
  if (scale < 1) info.append(el('small','',w('scale')+' '+Math.floor(scale*100)+'%'));
}
function choose(value) {
  if (!current) return;
  const { results, winner, settings:{low,high} } = current;
  width = Math.max(low,Math.min(high,Math.round(value || low)));
  $('slider').value = $('where').value = width;
  $('prev').disabled = width === low;
  $('next').disabled = width === high;
  $('cursor').style.left = ((width-low+.5)/(high-low+1)*100)+'%';
  preview('before','original',results.original.rows[width-low]);
  preview('after',winner,results[winner].rows[width-low]);
}
function paint(id, result) {
  const {low,high} = current.settings;
  const count = high-low+1;
  $('count'+id).textContent = result.bad + ' / ' + count;
  $('bands'+id).replaceChildren(...result.ranges.map(([a,b]) => {
    const seg = el('span');
    seg.style.left = ((a-low)*100/count)+'%';
    seg.style.width = ((b-a+1)*100/count)+'%';
    return seg;
  }));
}
function render() {
  const { p, settings, winner, results } = current;
  const { low, high } = settings;
  const original = results.original, best = results[winner];
  $('feedback').textContent = w('ready');
  $('beforetag').textContent = w(settings.input) + ' · ' + settings.size + ' px';
  $('strategy').textContent = w(winner === 'original' ? 'initial' : winner);
  $('status').textContent = say(`需复核的栏宽从 ${original.bad} 个减至 ${best.bad} 个`,
    `Widths to review fell from ${original.bad} to ${best.bad}`);
  if (original.bad === best.bad) $('status').textContent = original.bad
    ? say(`仍有 ${best.bad} 个栏宽需复核`,`${best.bad} widths need review`)
    : say('所有栏宽均通过检查','All measured widths passed');
  $('explain').textContent = w('note');
  $('jump').disabled = !original.bad;
  const interior = !original.rows[0].issues.length && !original.rows.at(-1).issues.length;
  $('summary').textContent = interior && original.bad
    ? say(`${low} 和 ${high} px 两端都正常，中间有 ${original.bad} 个栏宽出错。`,
      `Both ${low} and ${high} px pass. ${original.bad} widths between them fail.`)
    : say('检查每个整数栏宽，优先保留已通过的排法。','Every integer width is measured. Previously clear widths must still pass.');
  for (const input of [$('slider'),$('where')]) {
    input.min = low;
    input.max = high;
  }
  $('ticks').replaceChildren(...Array.from({length:5},(_,i)=>el('span','', low+i*60)));
  paint(1,original);
  paint(2,best);
  $('findings').replaceChildren();
  for (const id of Object.keys(gauge.rule)) {
    const spans = gauge.intervals(original.rows,r=>r.issues.some(f=>f.id===id));
    if (!spans.length) continue;
    const row = el('div');
    row.append(el('b','',label(id)));
    for (const [a,b] of spans) {
      const button = el('button','',(a === b ? a : a+'–'+b)+' px');
      button.onclick = () => { choose(a); $('slider').focus(); };
      row.append(button);
    }
    $('findings').append(row);
  }
  if (!original.bad) $('findings').append(el('p','',w('infoPass')));
  const tips = { strict:'infoStrict', joined:'infoJoined', balanced:'infoBalanced',
    original:original.bad ? 'infoOriginal':'infoPass' };
  const idea = winner === 'balanced' && !p.groups.length
    ? say('启用严格断行，再用 text-wrap: balance 均衡行长。','Use strict breaks and text-wrap: balance to even out line lengths.')
    : w(tips[winner]);
  $('tip').textContent = idea + (winner==='original' ? '' : ' '+w('clean'));
  $('comparison').replaceChildren();
  for (const [key, result] of Object.entries(results)) {
    const tr = el('tr', key===winner ? 'chosen':'');
    const name = key==='original' ? w('before') : w(key);
    const state = result.addedOverflow ? say('新增溢出','Adds overflow') :
      result.newBad ? say(`新增 ${result.newBad} 个`,`${result.newBad} new`) :
      (key===winner ? say('推荐','Selected') : '—');
    tr.append(el('td','',name),el('td','',result.bad), el('td','',state));
    $('comparison').append(tr);
  }
  $('comparetitle').textContent = say('各排法的复核数量与取舍','Compare flagged widths and trade-offs');
  const family = getComputedStyle(specimenForFont(settings)).fontFamily;
  $('lab').replaceChildren();
  const css = 'margin:0;font-family:'+family+';font-size:'+settings.size+
    'px;font-weight:600;line-height:1.55;letter-spacing:normal;font-variant-numeric:tabular-nums;direction:ltr;text-align:left;'+gauge.style(winner, settings.input);
  $('html').value = '<h2 lang="zh-Hans" style="' + css.replaceAll('"','&quot;') + '">' +
    gauge.markup(p,winner) + '</h2>';
  choose(width);
}
function specimenForFont(settings) {
  const view = specimen(current.p,current.winner,settings,width);
  $('lab').replaceChildren(view.block);
  return view.block;
}
function demo(n) {
  $('copy').value = examples[n][2];
  $('base').value = examples[n][3];
  $('example').value = n;
  scan();
}
$('prev').onclick = ()=> choose(width-1);
$('next').onclick = ()=> choose(width+1);
$('where').onchange = e => choose(Number(e.target.value));
$('where').onkeydown = e => { if(e.key === 'Enter') e.target.blur(); };
$('slider').oninput = e => choose(Number(e.target.value));
$('jump').onclick = () => {
  const ranges = current.results.original.ranges;
  choose((ranges.find(([start]) => start > width) || ranges[0])[0]);
};
$('example').onchange = e => {if (e.target.value !== '') demo(+e.target.value);};
for (const k of ['font','size','base','low']) $(k).onchange = scan;
$('copy').oncompositionstart = () => { composing = true; };
$('copy').oncompositionend = () => { composing = false; schedule(); };
function schedule() {
  runId++;
  current = null;
  $('example').value = '';
  $('proof').inert = true;
  $('proof').setAttribute('aria-busy','true');
  $('print').disabled = true;
  clearTimeout(pending);
  if (!composing) pending = setTimeout(scan,260);
}
$('copy').oninput = schedule;
$('copy').onkeydown = e => { if (e.key==='Enter' && !e.isComposing) scan(); };
$('scan').onclick = scan;
$('clear').onclick = () => { $('copy').value=''; $('example').value=''; $('copy').focus(); scan(); };
$('locale').onclick = () => { lang = 1-lang; localize(); current ? render() : scan(); };
$('snippet').onclick = () => {
  $('codebox').open = !$('codebox').open;
  if ($('codebox').open) $('html').focus();
};
$('clipboard').onclick = async () => {
  $('html').select();
  try {
    await navigator.clipboard.writeText($('html').value);
    $('clipboard').textContent = w('copied');
  } catch {
    $('clipboard').textContent = w('fallback');
  }
  setTimeout(() => $('clipboard').textContent = w('clipboard'),2400);
};
$('print').onclick = () => { if(current) window.print(); };
$('save').onclick = () => {
  const data = { ...current.settings, pack:bundle.pin };
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'], {type:'application/json'}));
  link.download = 'wrap-gauge.local.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),3000);
};
window.addEventListener('resize', () => choose(width));
window.addEventListener('beforeprint',()=>choose(width));
window.addEventListener('afterprint',()=>choose(width));
localize();
demo(0);
