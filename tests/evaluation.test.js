const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {runEvaluation} = require('../evaluate.js');

const source = ['analytics.js', 'assistant.js', 'evaluation.js'].map(name =>
  fs.readFileSync(path.join(__dirname, '../web', name), 'utf8')).join('\n');
const {evaluateSuite, questionExamples} = vm.runInNewContext(source + '\n({evaluateSuite, questionExamples})');
const answer = {intent: 'priority', heading: 'Fix duplicate IDs.', detail: '10/12 ready.'};
const decline = {intent: 'unsupported', heading: 'Unknown.', detail: 'Insufficient evidence.'};

function simulate(pairs) {
  const cases = pairs.map(([expected], i) => ({id: String(i), question: 'Q' + i, expected, sample: 'input'}));
  return evaluateSuite({cases, reports: {input: {}}}, (_, question) => pairs[Number(question.slice(1))][1]);
}

test('wrong numbers, missed answers and justified refusals are distinct', () => {
  const {metrics, results} = simulate([
    [answer, answer], [answer, {...answer, detail: '11/12 ready.'}], [answer, decline],
    [decline, decline], [decline, answer],
  ]);
  assert.equal(results.map(row => row.outcome).join(','), 'correct,incorrect,unanswered,declined,incorrect');
  assert.equal(metrics.decisionAccuracy.percent, '40.00%');
  assert.equal(metrics.supportedAccuracy.percent, '33.33%');
  assert.equal(metrics.recommendationAccuracy.size, 3);
  assert.equal(metrics.refusalAccuracy.percent, '50.00%');
  assert.equal(metrics.unsupportedAnswerRate.percent, '50.00%');
});

test('refusing everything cannot inflate recommendation accuracy', () => {
  const {metrics} = simulate([[answer, decline], [decline, decline]]);
  assert.equal(metrics.recommendationAccuracy.percent, '0%');
  assert.equal(metrics.decisionAccuracy.percent, '50.00%');
  assert.equal(metrics.unanswered, 1);
});

test('no denominator gives N/A and whitespace is ignored', () => {
  const {metrics} = simulate([[answer, {...answer, detail: '10/12\nready. '}]]);
  assert.equal(metrics.refusalAccuracy.percent, 'N/A');
  assert.equal(metrics.decisionAccuracy.percent, '100%');
  assert.equal(simulate([[decline, decline]]).metrics.supportedAccuracy.percent, 'N/A');
});

test('invalid inputs do not produce a misleading score', () => {
  assert.throws(() => simulate([]), /No evaluation cases/);
  assert.throws(() => simulate([[answer, {}]]), /Invalid assistant response/);
  const item = {id: 'same', sample: 'input', question: 'Example?', expected: answer};
  assert.throws(() => evaluateSuite({cases: [item, item], reports: {input: {}}}, () => answer),
    /Invalid evaluation case/);
});

test('real suite reproduces all five manual outcomes and separates challenge questions', () => {
  const {metrics, groups, results} = runEvaluation();
  assert.equal(groups.manual.decisionAccuracy.hits, 5);
  assert.equal(groups.manual.total, 5);
  assert.equal(groups.challenge.total, 31);
  assert.equal(metrics.total, metrics.correct + metrics.incorrect + metrics.unanswered + metrics.declined);
  assert.equal(metrics.unsupportedAnswerRate.hits, 0);
  assert.equal(metrics.recommendationAccuracy.size, 8);
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const training = new Set(Object.values(questionExamples).flat().map(normalize));
  for (const row of results.filter(row => row.group === 'challenge')) {
    assert.ok(!training.has(normalize(row.question)), row.question);
  }
});

test('original, practice and fresh questions have separate totals and distinct prompts', () => {
  const original = runEvaluation();
  const sources = new Map(original.results.map(row => [row.id, row]));
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const seen = new Set([...original.results.map(row => row.question),
    ...Object.values(questionExamples).flat()].map(normalize));
  assert.equal(original.metrics.decisionAccuracy.hits, 36);
  for (const [name, size, refusals] of [['wording', 36, 12], ['holdout', 20, 6]]) {
    const report = runEvaluation(name);
    assert.equal(report.questionSet, name);
    assert.equal(report.metrics.total, size);
    assert.equal(report.groups[name].total, size);
    assert.equal(report.metrics.declined, refusals);
    assert.equal(report.metrics.incorrect, 0);
    for (const item of report.results) {
      assert.equal(item.group, name);
      assert.equal(item.sample, sources.get(item.reference).sample);
      assert.deepEqual(item.expected, sources.get(item.reference).expected);
      const key = normalize(item.question);
      assert.ok(!seen.has(key), item.question);
      seen.add(key);
    }
  }
});

test('invalid or unknown question sets are never scored as the original', () => {
  assert.throws(() => runEvaluation('other'), /Unknown question set/);
  const select = vm.runInNewContext(source + '\nrunQuestionSet');
  const data = {cases: [], variants: {wording: [{id: 'bad', reference: 'R99'}]}};
  assert.throws(() => select(data, 'wording'), /Missing reference/);
});
