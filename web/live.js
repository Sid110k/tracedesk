// Samples and uploaded files both use the same multipart validation route.
const samples = ['import.csv', 'corrected.csv'];

async function check(file, sample) {
  const name = file ? file.name : samples[sample];
  const controls = [el('before'), el('after'), el('choose'), el('file')];
  for (const control of controls) control.disabled = true;
  el('report').hidden = true;
  el('error').hidden = true;
  el('before').setAttribute('aria-pressed', sample === 0);
  el('after').setAttribute('aria-pressed', sample === 1);
  el('status').classList.remove('sr-only');
  put('status', 'Checking ' + name + '…');
  const controller = new AbortController();
  const signal = controller.signal;
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    if (!file) {
      const response = await fetch('/examples/' + name, {signal});
      if (!response.ok) throw new Error('Sample unavailable. Try uploading a CSV.');
      file = await response.blob();
    }
    if (!/\.csv$/i.test(name)) throw new Error('Choose a file ending in .csv.');
    if (file.size > 1024 * 1024) throw new Error('Choose a CSV of at most 1 MiB.');
    const body = new FormData();
    body.append('file', file, name);
    const response = await fetch('/api/v1/validate', {method: 'POST', body, signal});
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Check the file and try again.');
    const timing = response.headers.get('Server-Timing')?.match(/validate;dur=([0-9.]+)/);
    showReport({...result, name, duration: timing ? timing[1] + ' ms' : 'Unavailable'}, sample);
  } catch (error) {
    put('status', '');
    const message = error.name === 'Error' ? error.message :
      'Could not complete the check. Make sure the local server is running and try again.';
    put('error', name + ' — ' + message);
    el('error').hidden = false;
  } finally {
    clearTimeout(timer);
    el('status').classList.add('sr-only');
    for (const control of controls) control.disabled = false;
  }
}

el('upload').hidden = false;
el('format').hidden = false;
el('choose').onclick = () => el('file').click();
el('file').onchange = () => {
  const file = el('file').files[0];
  el('file').value = ''; // Allow a corrected copy with the same filename.
  if (file) check(file);
};
el('before').onclick = () => check(null, 0);
el('after').onclick = () => check(null, 1);
check(null, 0);

async function loadEvaluationSuite() {
  const response = await fetch('/evaluation.json', {cache: 'no-store'});
  if (!response.ok) throw new Error('Evaluation data unavailable');
  return response.json();
}
