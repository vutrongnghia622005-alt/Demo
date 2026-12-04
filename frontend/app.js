'use strict';
const $ = (id) => document.getElementById(id);
const METHODS = {
  contrast_stretch: { name: 'Contrast stretching', description: 'Giãn khoảng phân vị cường độ ra [0, 1]. Các điểm ngoài khoảng được cắt về hai đầu.', controls: { low_pct: { label: 'Ngưỡng phân vị', format: v => `P${v} – P${100 - v}` } } },
  hist_eq: { name: 'Histogram equalization', description: 'Ánh xạ theo histogram toàn ảnh. Không có tham số điều chỉnh; vùng đệm đen cũng góp vào phân bố.', controls: {} },
  clahe: { name: 'CLAHE', description: 'Cân bằng histogram cục bộ với giới hạn tương phản. Lưới xác định số tile, không phải kích thước pixel.', controls: { clip_limit: { label: 'Clip limit' }, tile_grid: { label: 'Lưới tile', format: v => `${v} × ${v}` } } },
  gamma: { name: 'Gamma correction', description: 'Biến đổi s = rᵞ. Gamma dưới 1 làm sáng; gamma trên 1 làm tối ảnh đã chuẩn hóa.', controls: { gamma: { label: 'Gamma' } } },
  unsharp: { name: 'Unsharp masking', description: 'Cộng phần chi tiết tách từ Gaussian blur vào ảnh gốc. Chi tiết và kết cấu cao tần có thể cùng tăng.', controls: { sigma: { label: 'Sigma Gaussian', format: v => `${v} px` }, amount: { label: 'Amount' } } }
};
let DATA, selected, method = 'hist_eq', params = {}, current, requestId = 0;
const fmt = (n, d = 4) => Number(n).toFixed(d);
const signed = (n, d = 2) => (n >= 0 ? '+' : '') + Number(n).toFixed(d);
const sameParams = (a, b) => Object.keys(b).every(k => Number(a[k]) === Number(b[k]));
function defaultParams() { return { ...DATA.defaults[method] }; }
function currentImage() { return DATA.images.find(i => i.id === selected); }
function setStatus(message) { $('action-status').textContent = message; }
function buildControls() {
  const info = METHODS[method];
  $('method-description').textContent = info.description;
  $('parameters').replaceChildren();
  Object.entries(info.controls).forEach(([key, definition]) => {
    const values = [...new Set(DATA.configs[method].map(c => c[key]))].sort((a, b) => a - b);
    const wrap = document.createElement('div'); wrap.className = 'parameter';
    const top = document.createElement('div'); top.className = 'param-top';
    const label = document.createElement('label'); label.htmlFor = `param-${key}`; label.textContent = definition.label;
    const output = document.createElement('output'); output.className = 'param-value'; output.id = `value-${key}`; output.htmlFor = `param-${key}`;
    const format = definition.format || String;
    output.textContent = format(params[key]); top.append(label, output);
    const input = document.createElement('input'); input.type = 'range'; input.id = `param-${key}`; input.min = 0; input.max = values.length - 1; input.step = 1; input.value = values.indexOf(params[key]); input.setAttribute('aria-valuetext', format(params[key]));
    input.addEventListener('input', () => {
      params[key] = values[Number(input.value)];
      if (key === 'low_pct') params.high_pct = 100 - params.low_pct;
      output.textContent = format(params[key]); input.setAttribute('aria-valuetext', format(params[key]));
      render();
    });
    const ticks = document.createElement('div'); ticks.className = 'ticks'; ticks.setAttribute('aria-hidden', 'true');
    values.forEach(value => { const tick = document.createElement('span'); tick.textContent = format(value); ticks.append(tick); });
    wrap.append(top, input, ticks); $('parameters').append(wrap);
  });
  if (!Object.keys(info.controls).length) { const note = document.createElement('p'); note.className = 'small-note'; note.textContent = 'Phương pháp này không có tham số.'; $('parameters').append(note); }
}
function card(label, value, context, emphasis = false) {
  const root = document.createElement('div'); root.className = 'metric-card' + (emphasis ? ' emphasis' : '');
  const icons = { 'RMS contrast': 'activity', 'Thay đổi RMS': 'arrow-down', 'Shannon entropy': 'layers', EPI: 'zap' };
  const icon = document.createElement('span'); icon.className = 'metric-icon'; icon.setAttribute('aria-hidden', 'true');
  const glyph = document.createElement('span'); glyph.className = `icon icon-${icons[label]}`; icon.append(glyph); root.append(icon);
  const body = document.createElement('div'); body.className = 'metric-body';
  for (const [className, text] of [['label', label], ['value', value], ['context', context]]) { const el = document.createElement('div'); el.className = className; el.textContent = text; body.append(el); }
  root.append(body);
  return root;
}
function histogram(original, enhanced) {
  const svg = $('histogram'); const chartWidth = window.matchMedia('(max-width:760px)').matches ? 340 : 760;
  svg.setAttribute('viewBox', `0 0 ${chartWidth} 220`);
  const left = 48, top = 18, width = chartWidth - 76, height = 155;
  const total = original.reduce((a, b) => a + b, 0);
  const a = original.map(v => v / total), b = enhanced.map(v => v / total);
  const max = Math.max(...a, ...b) * 1.1 || 1;
  const path = values => values.map((v, i) => `${i ? 'L' : 'M'}${(left + i * width / 255).toFixed(2)},${(top + height - v / max * height).toFixed(2)}`).join(' ');
  const grid = [0, .5, 1].map(t => `<line x1="${left}" x2="${left + width}" y1="${top + height * t}" y2="${top + height * t}" stroke="#e6edef"/><text x="${left - 8}" y="${top + height * t + 4}" text-anchor="end" fill="#647580" font-size="11">${((1 - t) * max * 100).toFixed(1)}%</text>`).join('');
  svg.innerHTML = `<title>Histogram ROI: ảnh gốc và ảnh đã xử lý</title>${grid}<path d="${path(a)} L${left + width},${top + height} L${left},${top + height} Z" fill="#91a6b3" fill-opacity=".2"/><path d="${path(a)}" fill="none" stroke="#91a6b3" stroke-width="1.5"/><path d="${path(b)} L${left + width},${top + height} L${left},${top + height} Z" fill="#087b77" fill-opacity=".12"/><path d="${path(b)}" fill="none" stroke="#087b77" stroke-width="1.8"/>`;
  for (const [t, label] of [[0, '0'], [.25, '0.25'], [.5, '0.5'], [.75, '0.75'], [1, '1']]) {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text'); text.setAttribute('x', left + t * width); text.setAttribute('y', '191'); text.setAttribute('text-anchor', 'middle'); text.setAttribute('fill', '#647580'); text.setAttribute('font-size', '11'); text.textContent = label; svg.append(text);
  }
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text'); text.setAttribute('x', left + width / 2); text.setAttribute('y', '214'); text.setAttribute('text-anchor', 'middle'); text.setAttribute('font-size', '11'); text.setAttribute('fill', '#647580'); text.textContent = 'Cường độ chuẩn hóa'; svg.append(text);
}
function roi() { for (const name of ['original-mask', 'enhanced-mask']) $(name).hidden = !$('show-roi').checked; }
function updateHash() { const p = new URLSearchParams({ image: selected, method, ...params }); history.replaceState(null, '', `#${p}`); }
function render() {
  const item = currentImage(); current = item.variants[method].find(v => sameParams(v.params, params));
  if (!current) throw new Error('Không tìm thấy cấu hình đã tính.');
  const id = ++requestId;
  $('class-label').textContent = item.label; $('class-label').className = 'chip' + (item.label === 'TB' ? ' tb' : '');
  $('shape-label').textContent = `${item.shape[1]} × ${item.shape[0]} px`;
  $('selected-id').textContent = item.id;
  $('selected-thumb').src = item.original;
  $('enhanced-title').textContent = METHODS[method].name;
  const preset = sameParams(params, DATA.defaults[method]);
  $('preset-label').textContent = preset ? 'Cấu hình dùng trong báo cáo' : 'Cấu hình khám phá · ngoài báo cáo';
  $('preset-label').className = 'preset-label' + (preset ? '' : ' changed');
  for (const name of ['zoom-original', 'zoom-enhanced']) $(name).setAttribute('aria-busy', 'true');
  const imagePaths = [item.original, current.image];
  Promise.all(imagePaths.map(src => new Promise((resolve, reject) => { const image = new Image(); image.onload = resolve; image.onerror = reject; image.src = src; }))).then(() => {
    if (id !== requestId) return;
    $('original-image').src = item.original; $('enhanced-image').src = current.image;
    $('original-image').alt = `Ảnh gốc ${item.id}, nhãn ${item.label}`;
    $('enhanced-image').alt = `${METHODS[method].name} trên ${item.id}`;
    for (const name of ['original-mask', 'enhanced-mask']) $(name).src = item.mask;
    for (const name of ['zoom-original', 'zoom-enhanced']) $(name).setAttribute('aria-busy', 'false');
  }).catch(() => { if (id === requestId) setStatus('Không tải được ảnh. Hãy tải lại trang.'); });
  const m = current.metrics, base = item.baseline;
  $('metric-cards').replaceChildren(
    card('RMS contrast', fmt(m.rms_contrast), 'Ảnh gốc: ' + fmt(base.rms_contrast)),
    card('Thay đổi RMS', signed(m.rel_rms_change * 100) + '%', 'So với chính ảnh gốc', true),
    card('Shannon entropy', fmt(m.entropy, 3), 'Thay đổi: ' + signed(m.delta_entropy, 3) + ' bit'),
    card('EPI', fmt(m.epi), 'Tương quan Laplacian')
  );
  const rows = [['Michelson (P1/P99)', 'michelson', 'Tương phản theo phân vị'], ['HF gain', 'hf_gain', 'Tỷ lệ độ lệch chuẩn Laplacian'], ['Noise amplification proxy', 'noise_amp', 'Có đóng góp của kết cấu và biên'], ['AMBE', 'ambe', 'Độ lớn thay đổi độ sáng trung bình'], ['New saturation (%)', 'saturation_pct', 'Pixel mới gần 0 hoặc 1']];
  $('supplementary-rows').replaceChildren(...rows.map(([label, key, meaning]) => { const row = document.createElement('tr');[label, Number(base[key]).toPrecision(4), Number(m[key]).toPrecision(4), meaning].forEach(value => { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }); return row; }));
  histogram(item.histogram, current.histogram); roi(); updateHash(); setStatus('');
}
function restoreHash() {
  const saved = new URLSearchParams(location.hash.slice(1));
  selected = DATA.images.some(i => i.id === saved.get('image')) ? saved.get('image') : 'MCUCXR_0024_0';
  method = Object.hasOwn(METHODS, saved.get('method')) ? saved.get('method') : 'hist_eq';
  params = defaultParams();
  const candidate = { ...params }; Object.keys(candidate).forEach(k => { if (saved.has(k)) candidate[k] = Number(saved.get(k)); });
  if (DATA.configs[method].some(c => sameParams(c, candidate))) params = candidate;
}
async function start() {
  try {
    const response = await fetch('/api/results'); if (!response.ok) throw new Error('Không đọc được dữ liệu.'); DATA = await response.json();
    restoreHash();
    DATA.images.forEach(item => { const option = document.createElement('option'); option.value = item.id; option.textContent = `${item.id} · ${item.label}`; $('image-select').append(option); });
    $('image-select').value = selected; $('method-select').value = method;
    $('image-select').addEventListener('change', e => { selected = e.target.value; render(); });
    $('method-select').addEventListener('change', e => { method = e.target.value; params = defaultParams(); buildControls(); render(); });
    $('reset').addEventListener('click', () => { params = defaultParams(); buildControls(); render(); });
    $('show-roi').addEventListener('change', roi);
    $('download').addEventListener('click', () => {
      const item = currentImage();
      const values = { image: selected, label: item.label, method, parameters: JSON.stringify(params), metric_resolution: item.shape.join('x'), ...current.metrics };
      const escape = value => '"' + String(value).replaceAll('"', '""') + '"';
      const csv = Object.keys(values).join(',') + '\n' + Object.values(values).map(escape).join(',') + '\n';
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = `${selected}_${method}_metrics.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setStatus('Đã xuất metrics của cấu hình hiện tại.');
    });
    $('share').addEventListener('click', async () => { updateHash(); try { await navigator.clipboard.writeText(location.href); setStatus('Đã sao chép link cấu hình.'); } catch { setStatus('Sao chép địa chỉ trên thanh trình duyệt để chia sẻ cấu hình.'); } });
    for (const which of ['original', 'enhanced']) $('zoom-' + which).addEventListener('click', () => { if ($('zoom-' + which).getAttribute('aria-busy') === 'true') return; $('zoom-image').src = $(which + '-image').src; $('zoom-title').textContent = which === 'original' ? 'Ảnh gốc' : METHODS[method].name; $('zoom-dialog').showModal(); });
    $('close-zoom').addEventListener('click', () => $('zoom-dialog').close());
    window.addEventListener('resize', () => { if (current) histogram(currentImage().histogram, current.histogram); });
    buildControls(); render(); $('loading').hidden = true; $('app').hidden = false;
  } catch (error) { $('loading').textContent = 'Không tải được demo. Hãy tải lại trang hoặc chạy bằng HTTP server theo README.'; console.error(error); }
}
start();
