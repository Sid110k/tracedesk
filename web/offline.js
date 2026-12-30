const samples = /*REPORTS*/;
put('mode', 'Synthetic demo');
put('intro', 'Compare the original customer file with a corrected copy.');
put('privacy', 'Offline samples');
el('before').onclick = () => showReport(samples[0], 0);
el('after').onclick = () => showReport(samples[1], 1);
showReport(samples[0], 0);

function loadEvaluationSuite() {
  return /*SUITE*/;
}
