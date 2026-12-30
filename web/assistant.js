// Local, supervised nearest-neighbour classifier. Only labelled questions
// contribute to the model. Report fields never become training examples.
const questionExamples = {
  summary: [
    'Summarize this report', 'How many records are ready?', 'Is the batch ready for import?', 'Is this file ready?', 'Readiness rate',
    'Can I import all rows?', 'How many passed validation?', 'What percentage of rows passed?', 'How many records?',
    'What percentage is ready for import?', 'Give me a summary of the CSV',
    'Is the data ready?', 'How good is my data quality?', 'Total record count', 'What is the import status?',
  ],
  blockers: [
    'Why is the readiness rate low?', 'Why are records on hold?', 'What is blocking the import?', 'Why did rows fail?',
    'What went wrong?', 'What is wrong with my CSV?', 'What is wrong with my data?', 'Explain the errors', 'Error rate', 'List issues',
    'How many rows have problems?', 'Which checks failed?', 'Why are records blocked?', 'What are the issues with this file?',
    'How many records are on hold?', 'List affected lines',
  ],
  priority: [
    'What should I fix first?', 'Which issue has the biggest impact?',
    'Where should I start?', 'What is the top priority?', 'Recommend a fix',
    'What would release most rows?', 'Which issue gets the most records ready?',
    'Which correction would release the most records?', 'How can I improve readiness?',
    'Which problem should I focus on?', 'What should we work on next?', 'What needs attention first?',
    'Which issue takes priority?', 'Prioritize the issues', 'Where do I start fixing?',
    'What do we work on first?', 'What should I do next?', 'Prioritize fixes', 'What is the best next step?',
  ],
  duplicate: [
    'Explain duplicates', 'Which IDs are duplicated?', 'Why are customer IDs duplicated?', 'Duplicate rate',
    'Which lines share an ID?', 'How many duplicate records are there?',
    'How do I fix duplicate IDs?', 'How many records share an ID?', 'Repeated customer IDs',
    'What happens if I fix duplicate IDs?', 'What if I fix duplicates?', 'How many rows will be released if I fix duplicates?', 'Which records have duplicate customer IDs?',
  ],
  missing_id: [
    'Which records have no ID?', 'Missing ID', 'Explain missing customer IDs',
    'How do I fix blank IDs?', 'Which lines need customer IDs?', 'Missing identifiers',
    'How many rows lack an ID?', 'What if I fix missing IDs?', 'How many records have a missing ID?',
  ],
  missing_email: [
    'Which emails are missing?', 'How many records lack email addresses?',
    'Missing email', 'Why are blank emails an issue?', 'How do I fix missing emails?',
    'Which lines have no email?', 'Which records are missing emails?', 'What if I fix missing emails?',
  ],
  owner: [
    'Explain unknown teams', 'Which lines have an invalid owner?', 'Missing team',
    'How do I fix team assignments?', 'Which owners are unrecognized?', 'Are any teams invalid?',
    'How many records have unknown teams?', 'What if I fix unknown teams?',
  ],
  unsupported: [
    'How many duplicate emails?', 'Which team has the most issues?', 'Are emails invalid?',
    'How many invalid IDs?', 'How many email addresses?', 'How many teams?',
    'Which records have duplicate owners?', 'What is the most common issue?',
    'Which email addresses are duplicates?', 'How many customer IDs?', 'Missing records',
  ],
  timing: [
    'How long did validation take?', 'Validation time', 'How fast was the check?',
    'What was the processing time?', 'How many milliseconds did it take?',
  ],
};

const classifyQuestion = (() => {
  const skip = new Set(('a an the this my that it do does did have had is was are were i we can ' +
    'of for in on at there please tell me show list explain what how many why which give ' +
    'some any all about with has could you would will these to still currently now yet').split(' '));
  // Canonicalise both the labelled questions and user input. Match whole
  // phrases before individual words, including negation before stop words.
  function normalizePhrases(text) {
    return text.toLowerCase().replace(/’/g, "'").replace(/[-_\s]+/g, ' ')
      .replace(/\b(what|where|how)'s\b/g, '$1 is')
      .replace(/\bcustomer (rows?|records?|entries)\b/g, '$1')
      .replace(/\be mail\b/g, 'email')
      .replace(/\b(?:good to go|all set|ready to go)\b/g, 'ready')
      .replace(/\b(?:isn't|aren't|not) (?:yet )?ready\b/g, 'on hold')
      .replace(/\b(?:free|frees|freeing|freed) up\b/g, 'release')
      .replace(/\bfocus (?:my |our )?efforts?\b/g, 'focus')
      .replace(/\bcomes? first\b/g, 'first')
      .replace(/\b(?:what|which) (?:share|fraction) of\b/g, 'what percentage of')
      .replace(/\b(?:free|frees) (?=(?:the )?most\b)/g, 'release ')
      .replace(/\b(?:gets?|got) (.+) unblocked\b/g, 'release $1');
  }
  const forms = new Map(Object.entries({
    entry: 'record', entries: 'record', batch: 'file', identifier: 'id', identifiers: 'id',
    correction: 'fix', corrections: 'fix', fixing: 'fix', resolve: 'fix', resolved: 'fix',
    unblock: 'release', unblocks: 'release', unblocked: 'release', unblocking: 'release',
    releases: 'release', released: 'release', releasing: 'release', freeing: 'release',
    prioritize: 'priority', prioritise: 'priority', prioritizing: 'priority', prioritising: 'priority',
    prioritized: 'priority', prioritised: 'priority', priorities: 'priority',
    focus: 'work', tackle: 'fix', repeated: 'duplicate', begin: 'start',
    customers: 'record', records: 'record', rows: 'record', row: 'record', lines: 'record', line: 'record',
    ids: 'id', emails: 'email', addresses: 'address', teams: 'team', owners: 'owner',
    issues: 'issue', problems: 'issue', errors: 'error', fixes: 'fix', duplicates: 'duplicate',
    fixed: 'fix', rejected: 'fail', duplicated: 'duplicate', failed: 'fail', held: 'hold', blocked: 'blocking',
    summarise: 'summarize', unrecognised: 'unrecognized',
    percentage: 'rate', percent: 'rate', readiness: 'ready', checks: 'check',
    without: 'missing', blank: 'missing', no: 'missing', lack: 'missing',
  }));
  function tokens(normalized) {
    return (normalized.match(/[a-z0-9]+/g) || [])
      .filter(word => !skip.has(word)).map(word => forms.get(word) || word);
  }

  // Binary term frequency and smoothed inverse document frequency.
  const documents = [];
  const frequencies = new Map();
  for (const [intent, examples] of Object.entries(questionExamples)) {
    for (const example of examples) {
      const terms = new Set(tokens(normalizePhrases(example)));
      documents.push({intent, terms});
      for (const term of terms) frequencies.set(term, (frequencies.get(term) || 0) + 1);
    }
  }
  const weights = new Map();
  for (const [term, count] of frequencies) {
    weights.set(term, (1 + Math.log((1 + documents.length) / (1 + count))) ** 2);
  }
  function norm(terms) {
    return Math.sqrt([...terms].reduce((sum, term) => sum + weights.get(term), 0));
  }
  for (const doc of documents) doc.length = norm(doc.terms);

  return question => {
    if (!question || question.length > 200) return null;
    // Only explicit line requests can select evidence by number.
    const line = question.match(/^(?:(?:please )?(?:explain|check|why (?:is|was)|what (?:is|went) wrong (?:with|on)) )?(?:csv )?line #?(\d{1,7})(?: (?:on hold|blocked|flagged))?[?.!]?$/i);
    if (line) return {intent: 'line', number: Number(line[1])};
    question = normalizePhrases(question)
      .replace(/\b\d+ (?=(?:rows|records) (?:on hold|blocked)\b)/gi, '');
    if (/[^a-z\s?.!',_-]|\b(and|or|not|except|never)\b/i.test(question)) return null;
    const terms = new Set(tokens(question));
    if (!terms.size || [...terms].some(term => !weights.has(term))) return null;
    // A priority request is about competing checks, not a person or team.
    const ranking = ['priority', 'first', 'most', 'biggest'].some(word => terms.has(word));
    if (ranking && /\b(?:teams?|owners?|emails?|ids?)\b/.test(question)) return null;
    if (ranking && /\bcustomers?\b/.test(question) && !terms.has('fix') && !terms.has('issue')) return null;
    if (terms.has('release') && !terms.has('most') && !['fix', 'issue', 'duplicate', 'missing', 'unknown']
      .some(word => terms.has(word))) return null;
    // Keep distinct checks separate, even when the words look very similar.
    const email = terms.has('email') || terms.has('address');
    const team = terms.has('team') || terms.has('owner');
    const id = terms.has('id') || terms.has('duplicate');
    if ((email || team || id) && terms.has('ready')) return null;
    if (Number(email) + Number(team) + Number(id) > 1) return null;
    if (email && !terms.has('missing')) return null;
    if (terms.has('duplicate') && terms.has('missing')) return null;
    const length = norm(terms);
    const scores = new Map();
    for (const doc of documents) {
      let dot = 0;
      for (const term of terms) if (doc.terms.has(term)) dot += weights.get(term);
      const similarity = dot / (length * doc.length);
      scores.set(doc.intent, Math.max(scores.get(doc.intent) || 0, similarity));
    }
    const [[intent, best], [, second]] = [...scores].sort((a, b) => b[1] - a[1]);
    // Similarity is a retrieval score, not a probability of correctness.
    if (intent === 'unsupported') return null;
    if (email && intent !== 'missing_email') return null;
    if (team && intent !== 'owner') return null;
    if (id && !['duplicate', 'missing_id'].includes(intent)) return null;
    if (best < 0.62 || best - second < 0.08) return null;
    return {intent};
  };
})();

function lineSample(lines) {
  const unique = [...new Set(lines)].sort((a, b) => a - b);
  const rest = unique.length > 6 ? ' and ' + (unique.length - 6) + ' more' : '';
  return (unique.length === 1 ? 'Line ' : 'Lines ') + unique.slice(0, 6).join(', ') + rest + '.';
}

function answerQuestion(report, question, index) {
  const match = classifyQuestion(question.trim());
  const unsupported = {
    intent: 'unsupported', heading: 'I can’t verify that from this report.',
    detail: 'Ask about one check, readiness, or a CSV line. I can suggest fixes but cannot change records.',
  };
  if (!match) return unsupported;
  const {intent, number} = match;
  const {total, ready, held, cases} = report;
  if (intent === 'line') {
    const issues = cases.filter(issue => issue.lines.includes(number));
    if (!issues.length) return {...unsupported,
      detail: 'No issue lists that line. A blank, absent or passing line may be missing from the issue list.'};
    return {intent, heading: 'Line ' + number + ' is on hold.',
      detail: issues.map(issue => issue.title + '. ' + issue.reason + ' ' + issue.action).join('\n')};
  }
  if (intent === 'timing') {
    if (!report.duration || report.duration === 'Unavailable') {
      return {...unsupported, detail: 'No validation time was recorded. Try the live dashboard.'};
    }
    return {intent, heading: 'Validation took ' + report.duration + '.',
      detail: 'This measures the CSV checks on the server, excluding upload and display time.'};
  }
  const {fixes, groups} = index || indexIssues(cases);
  const counts = [...fixes.values()].map(fix => fix.title + ' (' + fix.affected + ')');
  if (intent === 'summary' || intent === 'blockers') {
    const heading = ready + ' of ' + total + ' ready (' + rate(ready, total) + '). ' +
      held + ' on hold (' + rate(held, total) + ' error rate).';
    const detail = held ? counts.join(' · ') + '. ' + lineSample(cases.flatMap(issue => issue.lines)) +
      ' Each held record counts once, even if it fails several checks.' :
      'All records passed these four checks. Email validity and existing CRM records still need review.';
    return {intent, heading, detail};
  }
  const {additional} = project(groups, new Set());
  if (intent === 'priority') {
    if (!held) return {intent, heading: 'No issues to prioritise.',
      detail: 'All four checks passed. Verify the source before importing.'};
    const gain = Math.max(0, ...additional.values());
    if (!gain) return {intent, heading: 'No single fix would release a record.',
      detail: 'Every held record has multiple issues. Try a combination in Compare fixes.'};
    const top = [...fixes.values()].filter(fix => additional.get(fix.code) === gain);
    const names = top.map(fix => fix.title[0].toLowerCase() + fix.title.slice(1));
    const action = top.length === 1 ? cases.find(issue => issue.code === top[0].code).action + ' ' : '';
    return {intent, heading: top.length === 1 ? 'Start with the ' + names[0] + ' issue.' :
      'Equal impact for ' + names.join(' and ') + '.',
      detail: 'Resolving ' + (top.length > 1 ? 'any one of these checks' : 'this issue') +
        ' across the file could raise readiness from ' + ready + '/' + total + ' to ' +
        (ready + gain) + '/' + total + ' (' + rate(ready + gain, total) +
        '). ' + action + 'Validate a corrected copy to confirm.'};
  }

  const titles = {duplicate: 'Duplicate customer ID', missing_id: 'Missing customer ID',
    missing_email: 'Missing email', owner: 'Unknown team'};
  const fix = fixes.get(intent);
  if (!fix) return {intent, heading: titles[intent] + ' · 0 of ' + total + ' records',
    detail: 'No rows failed this check in the current file.'};
  const issues = cases.filter(issue => issue.code === intent);
  const sample = lineSample(issues.flatMap(issue => issue.lines));
  const gain = additional.get(intent) || 0;
  return {intent, heading: fix.title + ' · ' + fix.affected + ' of ' + total +
      ' records (' + rate(fix.affected, total) + ')',
    detail: sample + ' ' + issues[0].reason +
      ' ' + issues[0].action + '\nFixing only this issue could release ' + gain +
      (gain === 1 ? ' record.' : ' records.') + ' Projected readiness would be ' +
      (ready + gain) + '/' + total + ' (' + rate(ready + gain, total) + ').'};
}
