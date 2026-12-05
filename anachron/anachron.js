(() => {
  'use strict';

  const DATA = '/anachron/data/';
  const DAYS = [28, 14, 7, 1];
  const MODELS = [
    { key: 'gpt-5-mini', id: 'gpt-5-mini-2025-08-07', name: 'GPT-5 mini' },
    { key: 'gpt-5.4-mini', id: 'gpt-5.4-mini-2026-03-17', name: 'GPT-5.4 mini' }
  ];
  const GROUPS = [
    ['US elections', 'US presidential election', ['election-2020', 'election-2024']],
    ['Monetary policy', 'September Fed decision', ['fomc-2020', 'fomc-2022']],
    ['Film awards', 'Academy Awards', ['academy-2019', 'academy-2021']],
    ['Professional football', 'Super Bowl', ['superbowl-2022', 'superbowl-2023']]
  ];
  const STATUS = {
    invalid_output: 'The response failed strict validation, so it was excluded from scoring.',
    missing: 'No forecast was recorded for this cell.'
  };

  const root = document.getElementById('ax-explorer');
  if (!root) return;
  const $ = (id) => document.getElementById(id);
  const svgNS = 'http://www.w3.org/2000/svg';

  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/);
    const head = lines.shift().split(',');
    return lines.map((line) => {
      const cells = line.split(',');
      return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']));
    });
  };
  const pct = (p) => `${Math.round(p * 1000) / 10}%`;
  const fmtCutoff = (iso) => iso.replace('T', ' ').replace(/:00Z$/, ' UTC').replace(/:00 UTC$/, ' UTC');
  const el = (tag, attrs = {}, text) => {
    const node = tag.startsWith('svg:') ? document.createElementNS(svgNS, tag.slice(4)) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };

  let events, rows, responses;
  const state = { event: 'fomc-2022', model: 'gpt-5-mini', days: 1 };

  const readURL = () => {
    const q = new URLSearchParams(location.search);
    if (events[q.get('event')] && GROUPS.some((g) => g[2].includes(q.get('event')))) state.event = q.get('event');
    if (MODELS.some((m) => m.key === q.get('model'))) state.model = q.get('model');
    if (DAYS.includes(Number(q.get('days')))) state.days = Number(q.get('days'));
  };
  const writeURL = () => {
    const q = new URLSearchParams({ event: state.event, model: state.model, days: String(state.days) });
    history.replaceState(null, '', `?${q}${location.hash}`);
  };

  const modelId = () => MODELS.find((m) => m.key === state.model).id;
  const cell = (days) => rows.find((r) => r.cohort === 'main' && r.event === state.event && r.model === modelId() && Number(r.days_before_decision) === days);
  const response = (c) => c && responses.find((x) => x.cohort === 'main' && x.event === c.event && x.model === c.model && x.cutoff === c.cutoff);
  const series = () => DAYS.map((d) => {
    const c = cell(d);
    const ok = c && c.status === 'valid' && c.probability_yes !== '';
    return { days: d, cell: c, p: ok ? Number(c.probability_yes) : null };
  });

  const buildRadios = (container, name, options, onChange) => {
    container.replaceChildren(...options.map((o) => {
      const label = el('label');
      const input = el('input', { type: 'radio', name, value: o.value });
      input.addEventListener('change', () => onChange(o.value));
      label.append(input, el('span', {}, o.label));
      return label;
    }));
  };
  const syncRadios = (container, value) => {
    for (const input of container.querySelectorAll('input')) input.checked = input.value === String(value);
  };

  const renderChart = () => {
    const ev = events[state.event];
    const pts = series();
    const host = $('ax-svg');
    const W = Math.max(280, Math.round(host.clientWidth || 560));
    const H = W < 420 ? 230 : 260;
    const m = { l: 40, r: W < 420 ? 84 : 92, t: 26, b: 42 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const x = (d) => m.l + ((28 - d) / 28) * pw;
    const y = (p) => m.t + (1 - p) * ph;
    const svg = el('svg:svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-labelledby': 'ax-svg-title' });
    const name = MODELS.find((mm) => mm.key === state.model).name;
    const desc = pts.map((p) => `${p.days} days before: ${p.p == null ? 'no valid forecast' : pct(p.p)}`).join('; ');
    svg.append(el('svg:title', { id: 'ax-svg-title' }, `${name}, probability of YES. ${desc}. Outcome: ${ev.outcome ? 'YES' : 'NO'}.`));

    const sel = x(state.days);
    svg.append(el('svg:rect', { class: 'ax-sel-band', x: sel - 14, y: m.t, width: 28, height: ph, rx: 3 }));
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      svg.append(el('svg:line', { class: v === 0 ? 'ax-axis' : 'ax-grid', x1: m.l, x2: x(0), y1: y(v), y2: y(v) }));
      svg.append(el('svg:text', { class: 'ax-s', x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, `${v * 100}%`));
    }
    svg.append(el('svg:text', { class: 'ax-t', x: m.l - 34, y: 12 }, 'Probability of YES'));
    for (const d of DAYS) svg.append(el('svg:text', { class: 'ax-s', x: x(d), y: m.t + ph + 16, 'text-anchor': 'middle' }, String(d)));
    svg.append(el('svg:text', { class: 'ax-s', x: m.l + pw / 2, y: H - 6, 'text-anchor': 'middle' }, 'Days before decision'));

    svg.append(el('svg:line', { class: 'ax-decision', x1: x(0), x2: x(0), y1: m.t, y2: m.t + ph }));
    svg.append(el('svg:text', { class: 'ax-s', x: x(0) + 5, y: m.t + ph + 16 }, 'Decision'));
    const oy = y(ev.outcome);
    svg.append(el('svg:rect', { class: 'ax-out', x: x(0) - 5, y: oy - 5, width: 10, height: 10, transform: `rotate(45 ${x(0)} ${oy})` }));
    svg.append(el('svg:text', { class: 'ax-t', x: x(0) + 10, y: oy + (ev.outcome ? 4 : -18) }, `Outcome: ${ev.outcome ? 'YES' : 'NO'}`));
    svg.append(el('svg:text', { class: 'ax-s', x: x(0) + 10, y: oy + (ev.outcome ? 18 : -5) }, ev.outcome ? '(= 100%)' : '(= 0%)'));

    let path = '';
    pts.forEach((p, i) => {
      if (p.p == null) return;
      const prev = pts[i - 1];
      path += `${prev && prev.p != null ? 'L' : 'M'}${x(p.days)},${y(p.p)}`;
    });
    if (path) svg.append(el('svg:path', { class: 'ax-line', d: path }));

    for (const p of pts) {
      const cx = x(p.days);
      if (p.p == null) {
        svg.append(el('svg:circle', { class: 'ax-missing', cx, cy: y(0.5), r: 6 }));
        svg.append(el('svg:text', { class: 'ax-s', x: cx, y: y(0.5) - 12, 'text-anchor': 'middle' }, 'no valid'));
        svg.append(el('svg:text', { class: 'ax-s', x: cx, y: y(0.5) + 20, 'text-anchor': 'middle' }, 'forecast'));
        continue;
      }
      const cy = y(p.p);
      if (p.days === state.days) svg.append(el('svg:circle', { class: 'ax-ring', cx, cy, r: 9 }));
      const dot = el('svg:circle', { class: 'ax-dot', cx, cy, r: 5, 'data-days': p.days });
      dot.addEventListener('click', () => select({ days: p.days }));
      svg.append(dot);
      const pos = p.days === 1 ? { x: cx - 8, y: cy - 11, 'text-anchor': 'end' }
        : p.p > 0.92 ? { x: cx + 10, y: cy + 4, 'text-anchor': 'start' }
        : p.days === 28 ? { x: cx - 4, y: cy - 11, 'text-anchor': 'start' }
        : { x: cx, y: cy - 11, 'text-anchor': 'middle' };
      svg.append(el('svg:text', { class: 'ax-v', ...pos }, pct(p.p)));
    }
    host.replaceChildren(svg);
  };

  const list = (title, items) => {
    const frag = document.createDocumentFragment();
    frag.append(el('h4', {}, title));
    const ul = el('ul');
    for (const i of items) ul.append(el('li', {}, typeof i === 'string' ? i : i.text));
    frag.append(ul);
    return frag;
  };

  const renderDetail = () => {
    const ev = events[state.event];
    const c = cell(state.days);
    const box = $('ax-detail');
    const head = el('div', { class: 'ax-detail-head' });
    head.append(el('span', { class: 'ax-label' }, `${state.days} ${state.days === 1 ? 'day' : 'days'} before · cutoff ${fmtCutoff(c ? c.cutoff : ev.cutoffs[DAYS.indexOf(state.days)])}`));
    if (!c || c.status !== 'valid' || c.probability_yes === '') {
      const note = el('p', { class: 'ax-gap-note' });
      note.append(el('strong', {}, 'No valid forecast. '), STATUS[c ? c.status : 'missing'] || `Status: ${c.status}.`);
      if (c) note.append(` Recorded status: `, el('code', {}, c.status), '. The chart leaves a gap rather than filling it.');
      box.replaceChildren(head, note);
      return;
    }
    const r = response(c).response;
    const p = Number(c.probability_yes);
    head.append(el('span', { class: 'ax-prob' }, `${pct(p)} probability of YES`));
    const meta = el('p', { class: 'ax-small' });
    meta.append(`Outcome: `, el('span', { class: 'ax-outcome' }, ev.outcome ? 'YES' : 'NO'), ` · Brier loss for this forecast ${Number(c.brier).toFixed(4)}`);
    const quote = el('blockquote', { class: 'ax-rationale' });
    quote.append(el('p', {}, r.rationale));
    quote.append(el('p', { class: 'ax-quote-source' }, `${MODELS.find((m) => m.key === state.model).name} (${c.model}), closed-book rationale, verbatim.`));
    const more = el('details', { class: 'ax-more' });
    more.append(el('summary', {}, 'Claims, uncertainties and change factors'), list('Claims', r.claims), list('Uncertainties', r.uncertainties), list('What would change the forecast', r.change_factors));
    box.replaceChildren(head, meta, quote, more);
  };

  const render = () => {
    const ev = events[state.event];
    $('ax-event').value = state.event;
    syncRadios($('ax-model'), state.model);
    syncRadios($('ax-cutoff'), state.days);
    $('ax-question').textContent = ev.question;
    const meta = $('ax-meta');
    meta.replaceChildren(`Decision ${ev.decision_day} · Outcome: `, el('span', { class: 'ax-outcome' }, ev.outcome ? 'YES' : 'NO'), ` · ${ev.verification} `);
    const a = el('a', { href: ev.sources[0], target: '_blank', rel: 'noopener noreferrer' }, 'Resolution source');
    meta.append(a);
    renderChart();
    renderDetail();
  };

  const select = (patch) => {
    Object.assign(state, patch);
    writeURL();
    render();
  };

  const init = () => {
    const sel = $('ax-event');
    for (const [, label, ids] of GROUPS) {
      const og = el('optgroup', { label });
      for (const id of ids) og.append(el('option', { value: id }, `${label}, ${events[id].decision_day.slice(0, 4)}`));
      sel.append(og);
    }
    sel.addEventListener('change', () => select({ event: sel.value }));
    buildRadios($('ax-model'), 'ax-model', MODELS.map((m) => ({ value: m.key, label: m.name })), (v) => select({ model: v }));
    buildRadios($('ax-cutoff'), 'ax-cutoff', DAYS.map((d) => ({ value: String(d), label: `${d} d` })), (v) => select({ days: Number(v) }));
    for (const link of document.querySelectorAll('[data-ax-open]')) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const [event, model, days] = link.dataset.axOpen.split('|');
        select({ event, model, days: Number(days) });
        $('explore').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        $('ax-event').focus({ preventScroll: true });
      });
    }
    readURL();
    root.hidden = false;
    render();
    let w = root.clientWidth;
    new ResizeObserver(() => { if (root.clientWidth !== w) { w = root.clientWidth; renderChart(); } }).observe(root);
  };

  Promise.all([
    fetch(DATA + 'events.json').then((r) => r.json()),
    fetch(DATA + 'closed-book.csv').then((r) => r.text()),
    fetch(DATA + 'closed-book-responses.json').then((r) => r.json())
  ]).then(([e, csv, resp]) => {
    events = Object.fromEntries(e.map((x) => [x.id, x]));
    rows = parseCSV(csv);
    responses = resp;
    init();
  }).catch(() => {
    root.hidden = false;
    root.replaceChildren(el('p', { class: 'ax-gap-note' }, 'The forecast data could not be loaded. The files are listed under Data below.'));
  });
})();
