// The local API and the standalone demo share one report renderer.
const el = id => document.getElementById(id);
const put = (id, value) => { el(id).textContent = value; };
const pageSize = 5;

function add(parent, tag, css, value) {
  const node = document.createElement(tag);
  node.className = css;
  node.textContent = value;
  parent.append(node);
  return node;
}

function locationText(issue, limit = issue.lines.length) {
  const lines = issue.lines.slice(0, limit);
  const rest = issue.lines.length - lines.length;
  return (issue.lines.length > 1 ? 'Lines ' : 'Line ') + lines.join(', ') +
    (rest ? ' and ' + rest + ' more' : '');
}

function saveNotes(report, issue) {
  const note = [
    report.name, report.ready + ' ready, ' + report.held + ' on hold',
    el('title').textContent, el('reason').textContent,
    ...Array.from(el('evidence').children, node => node.textContent),
    el('action').textContent,
  ].join('\n');
  downloadText('tracedesk-' + (issue?.code || 'recheck') + '.txt', note);
}

function downloadText(filename, note) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([note], {type: 'text/plain'}));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

function showSummary(report) {
  for (const key of ['total', 'ready', 'held']) put(key, report[key]);
  put('count', report.cases.length);
  put('filename', report.name);
  el('empty').hidden = report.cases.length > 0;
  // Only offline samples include all physical line numbers. Never infer them
  // from the record count because the CSV can contain blank lines.
  el('strip').hidden = !report.rows;
  el('bar').hidden = !!report.rows;
  if (report.rows) {
    put('caption', 'CSV line numbers');
    const held = new Set(report.cases.flatMap(issue => issue.lines));
    el('strip').replaceChildren();
    for (const row of report.rows) {
      const bad = held.has(row.line);
      const block = add(el('strip'), 'span', 'block', row.line);
      block.classList.toggle('hold', bad);
      block.title = 'Line ' + row.line + ' · ' + row.key + (bad ? ' · On hold' : ' · Ready');
      block.setAttribute('aria-label', block.title);
    }
  } else {
    const percent = 100 * report.ready / report.total;
    put('caption', report.held + ' on hold');
    el('progress').style.width = percent + '%';
  }
}

function showAssistant(report, index) {
  const input = el('question');
  input.value = '';
  el('answer').hidden = true;
  for (const id of ['answer-title', 'answer-body', 'source']) put(id, '');
  input.oninput = () => { el('answer').hidden = true; };

  function ask() {
    const result = answerQuestion(report, input.value, index);
    put('answer-title', result.heading);
    put('answer-body', result.detail);
    put('source', result.intent === 'unsupported' ? 'Try an example above.' :
      'Source · ' + report.name + ' · Current validation results');
    el('answer').hidden = false;
  }
  el('ask-form').onsubmit = event => {
    event.preventDefault();
    ask();
  };
  el('examples').replaceChildren();
  const questions = report.held
    ? ['Why are records on hold?', 'What should I fix first?', 'Explain line ' + report.cases[0].lines[0]]
    : ['How many records are ready?', 'Any duplicates?', 'What should I fix first?'];
  for (const question of questions) {
    const button = add(el('examples'), 'button', '', question);
    button.type = 'button';
    button.onclick = () => { input.value = question; ask(); };
  }
}

function showReport(report, sample) {
  el('before').setAttribute('aria-pressed', sample === 0);
  el('after').setAttribute('aria-pressed', sample === 1);
  showSummary(report);
  const index = indexIssues(report.cases);
  showAnalytics(report, index);
  showAssistant(report, index);
  const issues = report.cases;
  let start = 0;

  function select(index) {
    const issue = issues[index];
    for (const block of el('strip').children) {
      block.classList.toggle('active', !!issue?.lines.includes(Number(block.textContent)));
    }
    Array.from(el('cases').children).forEach((btn, i) => {
      btn.setAttribute('aria-pressed', i + start === index);
    });
    put('label', issue ? 'Issue ' + (index + 1) + ' of ' + issues.length : 'Review complete');
    put('title', issue?.title || 'All four checks passed');
    put('reason', issue?.reason || 'Every record has a unique, non-empty ID, an email value and a recognised team.');
    el('evidence').replaceChildren();
    if (issue) {
      add(el('evidence'), 'span', 'evidence', locationText(issue));
      add(el('evidence'), 'span', 'evidence', issue.evidence);
    } else {
      add(el('evidence'), 'span', 'evidence', report.ready + ' ready · 0 on hold');
    }
    put('next', issue ? 'Suggested next step' : 'Before importing');
    put('action', issue?.action || 'Verify the source values. These checks do not confirm email validity or compare IDs against existing CRM records.');
    el('save').onclick = () => saveNotes(report, issue);
  }

  function showPage(offset) {
    start = offset;
    el('cases').replaceChildren();
    issues.slice(start, start + pageSize).forEach((issue, i) => {
      const button = add(el('cases'), 'button', 'case', '');
      const icons = {duplicate: '×', missing_email: '@', owner: '?', missing_id: '#'};
      add(button, 'span', 'icon', icons[issue.code] || '!').setAttribute('aria-hidden', 'true');
      const text = add(button, 'span', '', '');
      add(text, 'strong', '', issue.title);
      add(text, 'span', 'small', locationText(issue, 3));
      add(button, 'span', 'chev', '›').setAttribute('aria-hidden', 'true');
      button.onclick = () => {
        select(start + i);
        if (window.matchMedia('(max-width: 870px)').matches) {
          el('detail').scrollIntoView({block: 'nearest'});
        }
      };
    });
    el('pages').hidden = issues.length <= pageSize;
    el('prev').disabled = start === 0;
    el('more').disabled = start + pageSize >= issues.length;
    put('page', (start + 1) + '–' + Math.min(start + pageSize, issues.length) + ' of ' + issues.length);
    select(start);
  }

  el('prev').onclick = () => showPage(start - pageSize);
  el('more').onclick = () => showPage(start + pageSize);
  showPage(0);
  el('report').hidden = false;
  put('status', report.name + ' checked. ' + report.ready + ' ready, ' + report.held + ' on hold.');
}
