import { saveCount, listCounts, deleteCount, resetAllData } from './db.js';

const MAX_SIDE = 1200; // big phone photos are scaled down before counting
const $ = (id) => document.getElementById(id);
const els = {
  status: $('status'), file: $('file'), drop: $('drop'), canvas: $('canvas'),
  count: $('count'), meta: $('meta'), save: $('save'), name: $('name'),
  separate: $('separate'), separation: $('separation'), sepVal: $('sepVal'),
  minFraction: $('minFraction'), minVal: $('minVal'), background: $('background'),
  viewResult: $('viewResult'), viewMask: $('viewMask'), viewOriginal: $('viewOriginal'),
  library: $('library'), empty: $('empty'), reset: $('reset'), storage: $('storage'),
};
const ctx = els.canvas.getContext('2d', { willReadFrequently: true });

let worker = null, workerReady = false, busy = false, pending = false;
let original = null, last = null, view = 'result', sourceName = '';

/* ---------- Worker (OpenCV.js / WebAssembly) ---------- */
function startWorker() {
  setStatus('Loading OpenCV.js (WebAssembly) in a background worker…', 'loading');
  worker = new Worker('worker.js');
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'ready') {
      workerReady = true;
      setStatus(`OpenCV.js ready — ${m.version}`, 'ok');
      if (original) run();
    } else if (m.type === 'result') {
      busy = false;
      last = m;
      showResult();
      if (pending) { pending = false; run(); }
    } else if (m.type === 'error') {
      busy = false;
      setStatus(m.message, 'error');
    }
  };
  worker.onerror = (e) => { busy = false; setStatus('Worker error: ' + e.message, 'error'); };
}

function settings() {
  return {
    separate: els.separate.checked,
    separation: Number(els.separation.value),
    minFraction: Number(els.minFraction.value),
    minArea: 20,
    background: els.background.value,
  };
}

function run() {
  if (!original) return;
  if (!workerReady) { setStatus('Still loading OpenCV.js — your photo will be counted as soon as it is ready.', 'loading'); return; }
  if (busy) { pending = true; return; }
  busy = true;
  setStatus('Counting…', 'loading');
  const copy = new Uint8ClampedArray(original.data); // keep the original for re-runs
  worker.postMessage(
    { type: 'count', width: original.width, height: original.height, pixels: copy.buffer, settings: settings() },
    [copy.buffer],
  );
}

/* ---------- Input ---------- */
function loadImage(src, name) {
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    els.canvas.width = w; els.canvas.height = h;
    ctx.drawImage(img, 0, 0, w, h);
    original = ctx.getImageData(0, 0, w, h);
    sourceName = name;
    els.name.value = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    last = null; view = 'result'; syncViewButtons();
    document.body.classList.add('has-image');
    run();
  };
  img.onerror = () => setStatus('That file could not be read as an image.', 'error');
  img.src = src;
}

els.file.addEventListener('change', () => {
  const f = els.file.files[0];
  if (f) loadImage(URL.createObjectURL(f), f.name);
});
['dragover', 'dragenter'].forEach((t) => els.drop.addEventListener(t, (e) => { e.preventDefault(); els.drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => els.drop.addEventListener(t, () => els.drop.classList.remove('over')));
els.drop.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if (f && f.type.startsWith('image/')) loadImage(URL.createObjectURL(f), f.name);
});
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => {
  const s = b.dataset.sample;
  if (b.dataset.sep) { els.separation.value = b.dataset.sep; updateLabels(); }
  loadImage(s, s.split('/').pop());
}));

/* ---------- Controls ---------- */
function updateLabels() {
  els.sepVal.textContent = Number(els.separation.value).toFixed(2);
  els.minVal.textContent = Math.round(Number(els.minFraction.value) * 100) + '%';
  els.separation.disabled = !els.separate.checked;
}
let debounce;
[els.separate, els.separation, els.minFraction, els.background].forEach((el) =>
  el.addEventListener('input', () => { updateLabels(); clearTimeout(debounce); debounce = setTimeout(run, 120); }));

function syncViewButtons() {
  [['result', els.viewResult], ['mask', els.viewMask], ['original', els.viewOriginal]]
    .forEach(([v, b]) => b.setAttribute('aria-pressed', String(view === v)));
}
els.viewResult.onclick = () => { view = 'result'; syncViewButtons(); draw(); };
els.viewMask.onclick = () => { view = 'mask'; syncViewButtons(); draw(); };
els.viewOriginal.onclick = () => { view = 'original'; syncViewButtons(); draw(); };

function draw() {
  if (view === 'original' || !last) { if (original) ctx.putImageData(original, 0, 0); return; }
  const data = view === 'mask' ? last.mask : last.pixels;
  ctx.putImageData(new ImageData(data, last.width, last.height), 0, 0);
}

function showResult() {
  draw();
  els.count.textContent = last.count;
  els.meta.textContent = `${last.background} background · avg size ${last.avgArea.toLocaleString()} px`
    + (last.removedAsNoise ? ` · ${last.removedAsNoise} speck${last.removedAsNoise > 1 ? 's' : ''} ignored` : '')
    + ` · ${last.ms} ms`;
  els.save.disabled = false;
  setStatus(`Counted ${last.count} item${last.count === 1 ? '' : 's'} in ${last.ms} ms (off the main thread).`, 'ok');
}

/* ---------- Saved counts (IndexedDB) ---------- */
function thumbnailBlob() {
  const t = document.createElement('canvas');
  const s = Math.min(1, 360 / Math.max(last.width, last.height));
  t.width = Math.round(last.width * s); t.height = Math.round(last.height * s);
  const tmp = document.createElement('canvas');
  tmp.width = last.width; tmp.height = last.height;
  tmp.getContext('2d').putImageData(new ImageData(last.pixels, last.width, last.height), 0, 0);
  t.getContext('2d').drawImage(tmp, 0, 0, t.width, t.height);
  return new Promise((res) => t.toBlob(res, 'image/jpeg', 0.8));
}

els.save.addEventListener('click', async () => {
  if (!last) return;
  els.save.disabled = true;
  try {
    await saveCount({
      name: els.name.value.trim() || 'Untitled count',
      source: sourceName,
      count: last.count,
      avgArea: last.avgArea,
      settings: settings(),
      thumb: await thumbnailBlob(),
    });
    setStatus('Saved. It will still be here after you refresh.', 'ok');
    renderLibrary();
  } catch (err) {
    setStatus('Could not save: ' + err.message, 'error');
  } finally {
    els.save.disabled = false;
  }
});

const urls = [];
async function renderLibrary() {
  urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  let rows = [];
  try { rows = await listCounts(); } catch (err) { setStatus('Storage unavailable: ' + err.message, 'error'); }
  els.library.innerHTML = '';
  els.empty.hidden = rows.length > 0;
  for (const r of rows) {
    const li = document.createElement('li');
    const url = URL.createObjectURL(r.thumb); urls.push(url);
    const when = new Date(r.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    li.innerHTML = `<img alt="" src="${url}"><div class="info"><strong></strong>
      <span class="big">${r.count}</span><small>${when} · separation ${r.settings.separate ? r.settings.separation.toFixed(2) : 'off'}</small></div>
      <button class="ghost" aria-label="Delete">Delete</button>`;
    li.querySelector('strong').textContent = r.name;
    li.querySelector('button').onclick = async () => { await deleteCount(r.id); renderLibrary(); };
    els.library.appendChild(li);
  }
  updateStorageEstimate();
}

async function updateStorageEstimate() {
  if (!navigator.storage?.estimate) return;
  const { usage } = await navigator.storage.estimate();
  els.storage.textContent = `Using about ${(usage / 1024).toFixed(0)} KB of browser storage.`;
}

let armed = false, armTimer;
els.reset.addEventListener('click', async () => {
  if (!armed) {
    armed = true; els.reset.textContent = 'Click again to erase everything';
    armTimer = setTimeout(() => { armed = false; els.reset.textContent = 'Reset app data'; }, 4000);
    return;
  }
  clearTimeout(armTimer); armed = false; els.reset.textContent = 'Reset app data';
  try { await resetAllData(); setStatus('All saved counts were erased.', 'ok'); }
  catch (err) { setStatus(err.message, 'error'); }
  renderLibrary();
});

function setStatus(text, kind) { els.status.textContent = text; els.status.dataset.kind = kind; }

updateLabels();
startWorker();
renderLibrary();
