// Usage: node evaluate.js [--set original|wording|holdout] [--json]. Runs the browser code without a web server.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');

function runEvaluation(name = 'original') {
  const suite = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-m', 'tracedesk.evaluation'],
    {cwd: __dirname, encoding: 'utf8'}));
  const source = ['analytics.js', 'assistant.js', 'evaluation.js'].map(name =>
    fs.readFileSync(path.join(__dirname, 'web', name), 'utf8')).join('\n');
  return vm.runInNewContext(source + '\nrunQuestionSet(suite, name)', {suite, name});
}

if (require.main === module) {
  const option = process.argv.indexOf('--set');
  const name = option < 0 ? 'original' : process.argv[option + 1];
  if (!['original', 'wording', 'holdout'].includes(name)) {
    console.error('Choose --set original, --set wording or --set holdout.');
    process.exit(2);
  }
  const report = runEvaluation(name);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('TraceDesk evaluation v' + report.version + ' · ' + report.questionSet);
    console.log(report.metrics);
    for (const row of report.results) {
      if (['incorrect', 'unanswered'].includes(row.outcome)) {
        console.log(row.id, row.outcome, row.question, '—', row.reason);
      }
    }
  }
}

module.exports = {runEvaluation};
