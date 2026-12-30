// Display rounded percentages without hiding rare errors on large uploads.
function rate(count, total) {
  if (!count) return '0%';
  if (count === total) return '100%';
  const rounded = (100 * count / total).toFixed(2);
  if (rounded === '100.00') return '>99.99%';
  if (rounded === '0.00') return '<0.01%';
  return rounded + '%';
}

// A fix covers one check across the file. Group identical sets of blockers
// once so toggling a checkbox only scans the small set of combinations.
function indexIssues(cases) {
  const fixes = new Map();
  const byLine = new Map();
  for (const {code, title, lines} of cases) {
    if (!fixes.has(code)) fixes.set(code, {code, title, affected: 0});
    for (const line of lines) {
      if (!byLine.has(line)) byLine.set(line, new Set());
      byLine.get(line).add(code);
    }
  }
  const groups = new Map();
  for (const blockers of byLine.values()) {
    for (const code of blockers) fixes.get(code).affected++;
    const key = [...blockers].sort().join(',');
    if (!groups.has(key)) groups.set(key, {blockers, count: 0});
    groups.get(key).count++;
  }
  return {fixes, groups};
}

function project(groups, selected) {
  let released = 0;
  const additional = new Map();
  for (const {blockers, count} of groups.values()) {
    const remaining = [...blockers].filter(code => !selected.has(code));
    if (!remaining.length) released += count;
    if (remaining.length === 1) {
      const code = remaining[0];
      additional.set(code, (additional.get(code) || 0) + count);
    }
  }
  return {released, additional};
}

function showAnalytics(report) {
  const {ready, held, total, duration = 'Offline sample'} = report;
  const {fixes, groups} = indexIssues(report.cases);
  const duplicates = fixes.get('duplicate')?.affected || 0;
  const readiness = rate(ready, total);
  const errorRate = rate(held, total);
  const duplicateRate = rate(duplicates, total);
  put('readiness', readiness);
  put('error-rate', errorRate);
  put('duplicate-rate', duplicateRate);
  put('duration', duration);
  el('planner').hidden = !held;
  el('options').replaceChildren();
  const selected = new Set();
  const options = [];
  const summary = n => n + '/' + total + ' ready (' + rate(n, total) + ')';
  put('actual', summary(ready));

  function update() {
    const {released, additional} = project(groups, selected);
    const projected = summary(ready + released);
    put('projected', projected);
    put('gain', '+' + released + ' ready');
    el('reset').disabled = !selected.size;
    for (const {code, input, impact} of options) {
      input.checked = selected.has(code);
      impact.textContent = input.checked ? 'Selected' : '+' + (additional.get(code) || 0) + ' ready';
    }
    el('export').onclick = () => {
      const note = [
        'TraceDesk | Validated results', 'Records: ' + total,
        'Ready: ' + ready + ' (' + readiness + ')',
        'On hold: ' + held + ' (' + errorRate + ' error rate)',
        'Duplicate records: ' + duplicates + ' (' + duplicateRate + ')',
        'Validation time: ' + duration,
      ];
      if (selected.size) note.push('', 'Projection only',
        'Assumed fixes: ' + [...selected].map(code => fixes.get(code).title).join(', '),
        'Projected: ' + projected, 'Validate a corrected CSV to confirm.');
      downloadText('tracedesk-kpis.txt', note.join('\n'));
    };
  }

  // Rank by the initial gain and keep focus and layout stable as users compare.
  const initial = project(groups, selected).additional;
  const score = fix => initial.get(fix.code) || 0;
  const ranked = [...fixes.values()].sort((a, b) => score(b) - score(a) || b.affected - a.affected);
  for (const {code, title, affected} of ranked) {
    const label = add(el('options'), 'label', 'option', '');
    const input = add(label, 'input', '', '');
    input.type = 'checkbox';
    input.value = code;
    const caption = add(label, 'span', '', title);
    add(caption, 'span', 'small', affected + (affected === 1 ? ' record' : ' records'));
    const impact = add(label, 'strong', 'impact', '');
    options.push({code, input, impact});
    input.onchange = () => {
      if (input.checked) selected.add(code);
      else selected.delete(code);
      update();
    };
  }
  el('reset').onclick = () => { selected.clear(); update(); };
  update();
}
