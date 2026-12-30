// Run with node --test tests/analytics.test.js (no npm packages required).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../web/analytics.js'), 'utf8');
const {rate, indexIssues, project} = vm.runInNewContext(source + '\n({rate, indexIssues, project})');

test('rates use total records as the denominator and preserve small nonzero values', () => {
  assert.equal(rate(8, 12), '66.67%');
  assert.equal(rate(4, 12), '33.33%');
  assert.equal(rate(2, 12), '16.67%');
  assert.equal(rate(0, 12), '0%');
  assert.equal(rate(12, 12), '100%');
  assert.equal(rate(1, 100000), '<0.01%');
  assert.equal(rate(99999, 100000), '>99.99%');
});

test('both missing fields must be fixed on the same row', () => {
  const {groups} = indexIssues([{code: 'missing_id', lines: [6]}, {code: 'missing_email', lines: [6]}]);
  for (const code of ['missing_id', 'missing_email']) {
    assert.equal(project(groups, new Set([code])).released, 0);
  }
  assert.equal(project(groups, new Set(['missing_id', 'missing_email'])).released, 1);
});

test('all 16 selections match independent row checks, including incremental gains', () => {
  const codes = ['duplicate', 'missing_id', 'missing_email', 'owner'];
  const cases = [
    {code: 'duplicate', lines: [3, 8]}, {code: 'duplicate', lines: [10, 14, 17]},
    {code: 'missing_email', lines: [3, 6, 8, 11]}, {code: 'missing_id', lines: [6, 19]},
    {code: 'owner', lines: [6, 10, 11]}, {code: 'owner', lines: [14, 19]},
  ];
  const {groups, fixes} = indexIssues(cases);
  assert.equal(fixes.get('duplicate').affected, 5);
  const held = new Set(cases.flatMap(issue => issue.lines));
  function expected(selected) {
    const blocked = cases.filter(issue => !selected.has(issue.code));
    return held.size - new Set(blocked.flatMap(issue => issue.lines)).size;
  }
  for (let mask = 0; mask < 16; mask++) {
    const selected = new Set(codes.filter((code, i) => mask & (1 << i)));
    const {released, additional} = project(groups, selected);
    assert.equal(released, expected(selected));
    for (const code of codes) {
      assert.equal(additional.get(code) || 0, expected(new Set([...selected, code])) - released);
    }
  }
});

test('clean upload clears all groups and suggested gains', () => {
  const {fixes, groups} = indexIssues([]);
  assert.equal(fixes.size, 0);
  assert.equal(project(groups, new Set()).released, 0);
});
