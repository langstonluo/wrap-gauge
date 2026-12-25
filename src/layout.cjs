// Both the browser and the independent JSON replay use the same pure evaluator.
function makeGauge(evidence) {
  const rule = Object.fromEntries(Object.entries(evidence).map(([id, item]) => [id, item.rule]));
  const segmenter = new Intl.Segmenter('zh-Hans', { granularity: 'grapheme' });
  const units = [...rule.measure.units].sort((a, b) => b.length - a.length)
    .map(u => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const quantity = new RegExp('(?<![0-9.])\\d+(?:\\.\\d+)?[ \\u00a0\\u202f]?(?:' +
    units + ')(?![a-zA-Z])', 'gu');
  const isHan = s => /^\p{Script=Han}/u.test(s);
  const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const modes = ['original', 'strict', 'joined', 'balanced'];

  function prepare(text) {
    if (typeof text !== 'string' || !text.trim() || text.length > 180 || /[\n\r\t]/.test(text)) {
      throw new Error('Use one non-empty headline of at most 180 UTF-16 code units.');
    }
    const glyphs = Array.from(segmenter.segment(text), ({ index: from, segment: char }) =>
      ({ from, to: from + char.length, char })).filter(g => g.char.trim());
    const starts = new Set(glyphs.map(g => g.from));
    const ends = new Set(glyphs.map(g => g.to));
    const groups = Array.from(text.matchAll(quantity), m => ({ from: m.index, to: m.index + m[0].length }))
      .filter(g => starts.has(g.from) && ends.has(g.to));
    return { text, glyphs, starts, groups };
  }

  function inspect(p, width, cuts, right) {
    if (!Number.isSafeInteger(width) || width <= 0 || !Number.isFinite(right) || right < 0 ||
        !Array.isArray(cuts) || cuts.some((x,i) => !p.starts.has(x) ||
          x <= (i ? cuts[i-1] : p.glyphs[0].from))) {
      throw new Error('Incomplete or invalid line geometry');
    }
    const issues = [];
    const push = (id, line, { from, to }) => issues.push({ id, line, from, to });
    let current = [];
    const lines = [current];
    for (const g of p.glyphs) {
      if (g.from === cuts[lines.length - 1]) {
        const prev = current.at(-1);
        if (rule.opening.marks.includes(prev.char)) push('opening',lines.length,prev);
        if (rule.closing.marks.includes(g.char)) push('closing',lines.length + 1,g);
        current = [];
        lines.push(current);
      }
      current.push(g);
    }
    for (const group of p.groups) {
      const i = cuts.findIndex(x => group.from < x && x < group.to);
      if (i >= 0) push('measure',i+1,group);
    }
    if (lines.length > 1) {
      let end = current.length;
      while (end && rule.tail.terminal.includes(current[end-1].char)) end--;
      if (end === 1 && isHan(current[0].char)) push('tail',lines.length,current[0]);
    }
    if (right > width + rule.overflow.tolerance) {
      issues.push({ id:'overflow', over: +(right-width).toFixed(3) });
    }
    return issues;
  }

  function slices(p, mode) {
    const parts = [];
    let pos = 0;
    for (const { from, to } of (['joined','balanced'].includes(mode) ? p.groups : [])) {
      if (pos < from) parts.push({ start: pos, text: p.text.slice(pos,from), keep: false });
      parts.push({ start: from, text: p.text.slice(from,to), keep: true });
      pos = to;
    }
    if (pos < p.text.length) parts.push({ start: pos, text: p.text.slice(pos), keep: false });
    return parts;
  }

  function markup(p, mode) {
    return slices(p, mode).map(s => s.keep
      ? '<span style="white-space:nowrap">' + escape(s.text) + '</span>' : escape(s.text)).join('');
  }

  function style(mode, input) {
    if (!modes.includes(mode) || !['normal','anywhere'].includes(input)) throw Error('Unknown style');
    return 'line-break:' + (mode === 'original' ? input : 'strict') + ';word-break:normal;' +
      'overflow-wrap:normal;white-space:normal;text-wrap:' + (mode === 'balanced' ? 'balance' : 'wrap') + ';';
  }

  // Ranges are inclusive. An omitted observation cannot silently become a passing width.
  function intervals(rows, flag = r => r.issues.length > 0) {
    const spans = [];
    for (const r of rows) {
      if (!flag(r)) continue;
      const prev = spans.at(-1);
      if (prev && prev[1] + 1 === r.width) prev[1] = r.width;
      else spans.push([r.width,r.width]);
    }
    return spans;
  }

  function evaluate(capture) {
    const { version, text, low, high, traces } = capture;
    if (version !== 1 || !Number.isSafeInteger(low) || !Number.isSafeInteger(high) ||
        low < 1 || high > 4096 || high < low || !traces || !Object.hasOwn(traces, 'original') ||
        Object.keys(traces).some(k => !modes.includes(k))) throw Error('Invalid width range or variants');
    const p = prepare(text);
    const results = {};
    for (const mode of modes.filter(x => Object.hasOwn(traces, x))) {
      const rows = [];
      for (const tuple of traces[mode]) {
        if (!Array.isArray(tuple) || tuple.length !== 4) throw Error('Invalid trace');
        const [start,end,cuts,right] = tuple;
        if (start !== low + rows.length || !Number.isSafeInteger(end) || end < start || end > high) {
          throw Error('Missing or overlapping observations');
        }
        for (let width = start; width <= end; width++) {
          const issues = inspect(p,width,cuts,right);
          rows.push({ width, cuts, right, issues });
        }
      }
      if (rows.length !== high-low+1) throw Error('Truncated capture');
      const base = results.original?.rows || rows;
      const over = r => r.issues.some(i => i.id === 'overflow');
      const addedOverflow = rows.some((r,i) => over(r) && !over(base[i]));
      const newBad = rows.filter((r,i) => r.issues.length && !base[i].issues.length).length;
      const bad = rows.filter(r => r.issues.length).length;
      const total = rows.reduce((n,r) => n + r.issues.length, 0);
      results[mode] = { rows, addedOverflow, newBad, bad, total, ranges: intervals(rows) };
    }
    // Never trade a clean width or a fitting box for a better aggregate count.
    let winner = 'original';
    for (const [key, stat] of Object.entries(results)) {
      if (stat.newBad || stat.addedOverflow) continue;
      if (stat.bad < results[winner].bad ||
          (stat.bad === results[winner].bad && stat.total < results[winner].total)) winner = key;
    }
    const resolved = results.original.rows.filter((r,i) => r.issues.length && !results[winner].rows[i].issues.length);
    const center = Math.floor((high + low) / 2);
    const fixed = resolved.sort((a,b) => Math.abs(a.width-center)-Math.abs(b.width-center))[0];
    const first = results.original.rows.findIndex(r => r.issues.length);
    return { p, results, winner, focus: fixed?.width ?? (first >= 0 ? low+first : center) };
  }

  function append(trace, width, cuts, right) {
    const last = trace.at(-1);
    if (last && last[1] + 1 === width && last[3] === right &&
        last[2].length === cuts.length && last[2].every((x,i) => x === cuts[i])) last[1] = width;
    else trace.push([width,width,cuts,right]);
  }
  return { rule, modes, prepare, inspect, evaluate, intervals, markup, slices, append, style };
}
if (typeof module !== 'undefined') module.exports = makeGauge;
