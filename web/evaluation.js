// Fixed response templates make a strict reference comparison reproducible.
// Whitespace changes are harmless, but a different number or action needs review.
function compareAnswer(expected, actual) {
  const clean = text => text.trim().replace(/\s+/g, ' ');
  if (actual.intent === 'unsupported' && expected.intent !== 'unsupported') {
    return {outcome: 'unanswered', reason: 'Declined an answerable question'};
  }
  if (actual.intent !== expected.intent) {
    return {outcome: 'incorrect', reason: expected.intent === 'unsupported'
      ? 'Answered beyond the evidence' : 'Chose a different question type'};
  }
  if (clean(actual.heading) !== clean(expected.heading) || clean(actual.detail) !== clean(expected.detail)) {
    return {outcome: 'incorrect', reason: 'Response differs from the reference'};
  }
  return expected.intent === 'unsupported'
    ? {outcome: 'declined', reason: 'Correctly declined'}
    : {outcome: 'correct', reason: 'Matches the reference'};
}

function evaluateSuite(suite, respond = answerQuestion) {
  const ids = new Set();
  const valid = value => typeof value === 'string' && value.trim().length > 0;
  const validAnswer = value => valid(value?.intent) && valid(value.heading) && valid(value.detail);
  const results = suite.cases.map(item => {
    const {id, sample, expected, question} = item;
    if (!valid(id) || ids.has(id) || !Object.hasOwn(suite.reports, sample) ||
        !valid(question) || !validAnswer(expected)) {
      throw new Error('Invalid evaluation case');
    }
    ids.add(id);
    const actual = respond(suite.reports[sample], question);
    if (!validAnswer(actual)) throw new Error('Invalid assistant response for ' + id);
    return {...item, actual, ...compareAnswer(expected, actual)};
  });
  if (!results.length) throw new Error('No evaluation cases');
  const groups = {};
  for (const group of ['manual', 'challenge']) {
    const rows = results.filter(row => row.group === group);
    if (rows.length) groups[group] = evaluationMetrics(rows);
  }
  return {version: suite.version, metrics: evaluationMetrics(results), groups, results};
}

function evaluationMetrics(results) {
  const total = results.length;
  const count = outcome => results.filter(row => row.outcome === outcome).length;
  const correct = count('correct');
  const incorrect = count('incorrect');
  const declined = count('declined');
  const unanswered = count('unanswered');
  const unsupported = results.filter(row => row.expected.intent === 'unsupported');
  const recommendations = results.filter(row => row.expected.intent === 'priority');
  const answeredBeyondEvidence = unsupported.filter(row => row.actual.intent !== 'unsupported').length;
  const ratio = (hits, size) => ({hits, size, percent: size ? rate(hits, size) : 'N/A'});
  return {
    total, correct, incorrect, unanswered, declined,
    decisionAccuracy: ratio(correct + declined, total),
    supportedAccuracy: ratio(correct, total - unsupported.length),
    recommendationAccuracy: ratio(recommendations.filter(row => row.outcome === 'correct').length, recommendations.length),
    refusalAccuracy: ratio(declined, unsupported.length),
    unsupportedAnswerRate: ratio(answeredBeyondEvidence, unsupported.length),
  };
}
