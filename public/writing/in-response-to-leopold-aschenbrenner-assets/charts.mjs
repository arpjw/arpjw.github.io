/** SVG markup for the essay's figures. Pure functions shared by the static build and the live controls. */
import {amdahl, agentModes, rsiBottleneck, revenueMeasures, rentPath, goldDelivery, propertyComponents} from './models.mjs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (v) => Math.round(v * 10) / 10;
const MINUS = '\u2212';
export const signed = (s) => s.replace(/^-/, MINUS);
export const num = (v, d = 0) => signed(v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}));
export const pct = (v, d = 0) => signed((v * 100).toFixed(d)) + '%';
export const sgnPct = (v, d = 1) => (v > 0 ? '+' : '') + pct(v, d);
export const times = (v, d = 2) => num(v, d) + '×';

const scale = (d0, d1, r0, r1_, log) => log
  ? (v) => r0 + (Math.log10(v) - Math.log10(d0)) / (Math.log10(d1) - Math.log10(d0)) * (r1_ - r0)
  : (v) => r0 + (v - d0) / (d1 - d0) * (r1_ - r0);

export function svg({w, h, label, cls = '', body}) {
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;
}

/** Axes frame. x/y: {min, max, log, ticks, fmt, title}. Returns {sx, sy, axes, m, w, h}. */
export function frame({w, h, m, x, y}) {
  const sx = scale(x.min, x.max, m.l, w - m.r, x.log);
  const sy = scale(y.min, y.max, h - m.b, m.t, y.log);
  let axes = '';
  for (const t of y.ticks) {
    axes += `<line class="wa-grid" x1="${m.l}" x2="${w - m.r}" y1="${r1(sy(t))}" y2="${r1(sy(t))}"/>`;
    axes += `<text class="wa-s" x="${m.l - 6}" y="${r1(sy(t) + 3.5)}" text-anchor="end">${esc((y.fmt || String)(t))}</text>`;
  }
  axes += `<line class="wa-axis" x1="${m.l}" x2="${w - m.r}" y1="${h - m.b}" y2="${h - m.b}"/>`;
  for (const t of x.ticks) {
    axes += `<text class="wa-s" x="${r1(sx(t))}" y="${h - m.b + 15}" text-anchor="middle">${esc((x.fmt || String)(t))}</text>`;
  }
  if (x.title) axes += `<text class="wa-s" x="${(m.l + w - m.r) / 2}" y="${h - 4}" text-anchor="middle">${esc(x.title)}</text>`;
  if (y.title) axes += `<text class="wa-s" x="${m.l - 6}" y="${m.t - 8}" text-anchor="start">${esc(y.title)}</text>`;
  return {sx, sy, axes, m, w, h};
}

export const path = (pts, sx, sy) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${r1(sx(a))},${r1(sy(b))}`).join('');
export const step = (pts, sx, sy) => pts.map(([a, b], i) => i ? `H${r1(sx(a))}V${r1(sy(b))}` : `M${r1(sx(a))},${r1(sy(b))}`).join('');

const both = (draw, label) => draw(600, false, label) + draw(340, true, label);

/* ---------- Amdahl and resource bottleneck ---------- */
const F_GRID = Array.from({length: 100}, (_, i) => i / 100);

// Swatch labels set inside the plot, beside the marks, for narrow layouts without room for end labels.
const key = (x, y, items) => items.map(([c, t, cls], i) => `<path class="wa-line ${c}" style="stroke-width:2" d="M${r1(x)},${r1(y + i * 15 - 4)}h16"/><text class="${cls}" x="${r1(x + 22)}" y="${r1(y + i * 15)}">${esc(t)}</text>`).join('');

export function amdahlChart({automatableShare, taskSpeedup}) {
  const now = amdahl({automatableShare, taskSpeedup});
  const label = `Line chart. Total workflow speedup against the share accelerated, for a ${num(taskSpeedup)}-times speedup of that share. At ${pct(automatableShare)} accelerated, the workflow is ${times(now.totalSpeedup)} faster. A dashed curve shows the ceiling if the accelerated share became instantaneous.`;
  return both((w, narrow) => {
    const h = narrow ? 230 : 240;
    const f = frame({w, h, m: {t: 26, r: narrow ? 14 : 124, b: 38, l: 36},
      x: {min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => pct(v), title: 'Share of the workflow accelerated'},
      y: {min: 1, max: 100, log: true, ticks: [1, 3, 10, 30, 100], fmt: (v) => v + '×', title: 'Total speedup (log scale)'}});
    const curve = F_GRID.map((s) => [s, amdahl({automatableShare: s, taskSpeedup}).totalSpeedup]);
    const ceil = F_GRID.map((s) => [s, Math.min(100, amdahl({automatableShare: s, taskSpeedup: 1e12}).totalSpeedup)]);
    const cx = f.sx(automatableShare), cy = f.sy(now.totalSpeedup);
    const endS = curve.at(-1), endC = ceil.at(-1);
    let b = f.axes;
    b += `<path class="wa-line wa-c3 rl-dash" d="${path(ceil, f.sx, f.sy)}"/>`;
    b += `<path class="wa-line wa-c1" d="${path(curve, f.sx, f.sy)}"/>`;
    b += `<line class="wa-axis" x1="${r1(cx)}" x2="${r1(cx)}" y1="${r1(cy)}" y2="${h - f.m.b}" stroke-dasharray="2 3"/>`;
    b += `<circle class="wa-f1" cx="${r1(cx)}" cy="${r1(cy)}" r="4.5"/>`;
    b += `<text class="wa-v" x="${r1(cx + (automatableShare > 0.7 ? -8 : 8))}" y="${r1(cy - 9)}" text-anchor="${automatableShare > 0.7 ? 'end' : 'start'}">${esc(times(now.totalSpeedup))}</text>`;
    if (narrow) b += key(f.sx(0) + 8, f.m.t + 10, [['wa-c1', `${num(taskSpeedup)}× on the accelerated share`, 'wa-t'], ['wa-c3 rl-dash', 'Ceiling: share instantaneous', 'wa-s']]);
    if (!narrow) {
      b += `<text class="wa-s" x="${w - f.m.r + 6}" y="${r1(f.sy(endC[1]) + 4)}">Ceiling: share</text><text class="wa-s" x="${w - f.m.r + 6}" y="${r1(f.sy(endC[1]) + 17)}">instantaneous</text>`;
      b += `<text class="wa-t" x="${w - f.m.r + 6}" y="${r1(f.sy(endS[1]) + 4)}">${esc(num(taskSpeedup))}× on the</text><text class="wa-t" x="${w - f.m.r + 6}" y="${r1(f.sy(endS[1]) + 17)}">accelerated share</text>`;
    }
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}

export function bottleneckChart(inputs) {
  const rows = rsiBottleneck(inputs);
  const fixed = rsiBottleneck({...inputs, relaxRate: 0});
  const last = rows.at(-1), lastFixed = fixed.at(-1);
  const top = Math.max(2, ...rows.map((r) => r.resourceCeiling), ...rows.map((r) => r.capabilityIndex));
  const yMax = top <= 4 ? 4 : top <= 6 ? 6 : top <= 10 ? 10 : Math.ceil(top / 5) * 5;
  const ticks = Array.from({length: 5}, (_, i) => r1(i * yMax / 4));
  const label = `Line chart, dimensionless scenario. Over ten years the capability index reaches ${num(last.capabilityIndex, 2)} when the bottleneck relaxes and ${num(lastFixed.capabilityIndex, 2)} when it persists. A dashed line marks the resource ceiling, ${num(last.resourceCeiling, 2)} by year ten.`;
  return both((w, narrow) => {
    const h = narrow ? 220 : 230;
    const f = frame({w, h, m: {t: 26, r: narrow ? 14 : 132, b: 38, l: 34},
      x: {min: 0, max: inputs.years || 10, ticks: [0, 2, 4, 6, 8, 10], title: 'Years (scenario time, not calendar dates)'},
      y: {min: 0, max: yMax, ticks, fmt: (v) => num(v, v % 1 ? 1 : 0), title: 'Index, start = 1'}});
    const p = (key, rs) => path(rs.map((r) => [r.year, r[key]]), f.sx, f.sy);
    let b = f.axes;
    b += `<path class="wa-line wa-c3 rl-dash" d="${p('resourceCeiling', rows)}"/>`;
    b += `<path class="wa-line wa-c2" d="${p('capabilityIndex', fixed)}"/>`;
    b += `<path class="wa-line wa-c1" d="${p('capabilityIndex', rows)}"/>`;
    const lab = (y, text, cls) => narrow ? '' : `<text class="${cls}" x="${w - f.m.r + 6}" y="${r1(y + 4)}">${esc(text)}</text>`;
    const ys = [f.sy(last.resourceCeiling), f.sy(last.capabilityIndex), f.sy(lastFixed.capabilityIndex)];
    // Separate overlapping end labels.
    const order = [0, 1, 2].sort((a, c) => ys[a] - ys[c]); const pos = [...ys];
    for (let i = 1; i < 3; i++) if (pos[order[i]] - pos[order[i - 1]] < 13) pos[order[i]] = pos[order[i - 1]] + 13;
    if (narrow) b += key(f.sx(0) + 8, f.m.t + 10, [['wa-c1', 'Relaxing bottleneck', 'wa-t'], ['wa-c2', 'Persistent bottleneck', 'wa-s'], ['wa-c3 rl-dash', 'Resource ceiling', 'wa-s']]);
    b += lab(pos[0], 'Resource ceiling', 'wa-s') + lab(pos[1], 'Relaxing bottleneck', 'wa-t') + lab(pos[2], 'Persistent bottleneck', 'wa-s');
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}

/* ---------- Agents ---------- */
const N_GRID = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000];

export function agentCharts({n, rho, pSuccess, commonMode}) {
  const now = agentModes({n, rho, pSuccess, commonMode});
  const label = `Two line charts against the number of agents on a log scale. Averaging: ${num(n)} agents with error correlation ${num(rho, 2)} are worth ${num(now.effectiveN, 1)} independent estimates. Search: with single-agent success ${pct(pSuccess)} and a ${pct(commonMode)} shared-outcome mixture, the chance of at least one verified success is ${pct(now.searchSuccess, 1)}, approaching ${pct(now.searchLimit, 1)}.`;
  const panel = (w, h, x0, title, key, yMax, yTicks, yFmt, valueText, limit) => {
    const f = frame({w, h, m: {t: 40, r: 14, b: 38, l: 38},
      x: {min: 1, max: 1000, log: true, ticks: [1, 10, 100, 1000], title: 'Agents (log scale)'},
      y: {min: 0, max: yMax, ticks: yTicks, fmt: yFmt}});
    const pts = N_GRID.map((k) => [k, agentModes({n: k, rho, pSuccess, commonMode})[key]]);
    let b = `<g transform="translate(${x0},0)">` + f.axes + `<text class="wa-t" x="${f.m.l}" y="14">${esc(title)}</text>`;
    if (limit != null) b += `<line class="wa-line wa-c3 rl-dash" x1="${f.m.l}" x2="${w - f.m.r}" y1="${r1(f.sy(limit))}" y2="${r1(f.sy(limit))}"/><text class="wa-s" x="${w - f.m.r}" y="${r1(f.sy(limit) - 5)}" text-anchor="end">Limit ${esc(pct(limit))}</text>`;
    b += `<path class="wa-line wa-c1" d="${path(pts, f.sx, f.sy)}"/>`;
    const v = now[key], cx = f.sx(n), cy = f.sy(Math.min(v, yMax));
    b += `<circle class="wa-f1" cx="${r1(cx)}" cy="${r1(cy)}" r="4.5"/>`;
    b += `<text class="wa-v" x="${f.m.l}" y="29">${esc(valueText)}</text>`;
    return b + '</g>';
  };
  const effMax = Math.max(10, Math.ceil(agentModes({n: 1000, rho, pSuccess, commonMode}).effectiveN / 10) * 10);
  const effCap = Math.min(effMax, 1000);
  const ticks = (mx) => [0, mx / 2, mx];
  const a = (w, h, x0) => panel(w, h, x0, 'Averaging estimates', 'effectiveN', effCap, ticks(effCap), (v) => num(v), `${num(now.effectiveN, 1)} effective estimates`, null);
  const s = (w, h, x0) => panel(w, h, x0, 'Search with a verifier', 'searchSuccess', 1, [0, 0.5, 1], (v) => pct(v), `${pct(now.searchSuccess, 1)} chance of a success`, now.searchLimit);
  return svg({w: 600, h: 230, label, cls: 'wa-wide', body: a(290, 230, 0) + s(290, 230, 310)})
    + svg({w: 340, h: 460, label, cls: 'wa-narrow', body: a(340, 225, 0) + `<g transform="translate(0,235)">${s(340, 225, 0)}</g>`});
}

/* ---------- Revenue measures ---------- */
export function revenueChart({initialMonthly, annualGrowth}) {
  const out = revenueMeasures({initialMonthly, annualGrowth});
  const label = `Bar chart in illustrative units. Twelve hypothetical monthly revenues sum to ${num(out.recognizedOverPeriod, 1)} recognized over the period. The final month multiplied by twelve gives an exit annualized pace of ${num(out.exitAnnualizedRunRate, 1)}.`;
  return both((w, narrow) => {
    const h = narrow ? 300 : 260;
    const topH = narrow ? 170 : 150;
    const yMax = niceMax(Math.max(...out.rows.map((r) => r.recognized), initialMonthly));
    const f = frame({w, h: topH, m: {t: 24, r: 12, b: 26, l: 40},
      x: {min: 0.5, max: 12.5, ticks: [1, 3, 6, 9, 12], fmt: (v) => 'M' + v},
      y: {min: 0, max: yMax, ticks: [0, yMax / 2, yMax], fmt: (v) => num(v, v % 1 ? 1 : 0), title: 'Monthly revenue recognized (illustrative units)'}});
    const bw = (f.sx(1) - f.sx(0)) * 0.7;
    let b = f.axes;
    for (const r of out.rows) {
      const x = f.sx(r.month) - bw / 2, y = f.sy(r.recognized);
      b += `<rect class="${r.month === 12 ? 'wa-f1' : 'wa-f2'}" x="${r1(x)}" y="${r1(y)}" width="${r1(bw)}" height="${r1(topH - f.m.b - y)}"/>`;
    }
    // Comparison of two annual-looking numbers.
    const cmax = niceMax(Math.max(out.recognizedOverPeriod, out.exitAnnualizedRunRate));
    const l = narrow ? 12 : 200, rr = w - (narrow ? 48 : 70), y0 = topH + (narrow ? 22 : 18);
    const sx = scale(0, cmax, l, rr);
    const bar = (y, v, text, cls) => (narrow
      ? `<text class="wa-s" x="${l}" y="${y - 4}">${esc(text)}</text>`
      : `<text class="wa-s" x="${l - 8}" y="${y + 11}" text-anchor="end">${esc(text)}</text>`)
      + `<rect class="wa-track" x="${l}" y="${y}" width="${r1(rr - l)}" height="15" rx="2"/>`
      + `<rect class="${cls}" x="${l}" y="${y}" width="${r1(Math.max(1, sx(v) - l))}" height="15" rx="2"/>`
      + `<text class="wa-v" x="${r1(Math.min(sx(v), rr) + 6)}" y="${y + 11.5}">${esc(num(v, 1))}</text>`;
    const gap = narrow ? 40 : 28;
    b += bar(y0 + (narrow ? 12 : 4), out.recognizedOverPeriod, 'Recognized over 12 months', 'wa-f2');
    b += bar(y0 + (narrow ? 12 : 4) + gap, out.exitAnnualizedRunRate, 'Final month × 12', 'wa-f1');
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}

export function niceMax(v) {
  if (!(v > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const k of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * p >= v) return k * p;
  return 10 * p;
}

/* ---------- Finite rent duration ---------- */
export function rentChart(inputs) {
  const out = rentPath(inputs);
  const label = `Bar chart in US dollar billions over a ${inputs.horizon}-year horizon. Pale bars show assumed yearly cash distributions; dark bars show their present value at a ${pct(inputs.discount)} discount rate. Present value of distributions: ${num(out.presentValueDistributableCash / 1e6, 2)} trillion dollars. Terminal value is zero.`;
  return both((w, narrow) => {
    const h = narrow ? 230 : 240;
    const yMaxB = niceMax(Math.max(...out.rows.map((r) => r.distributableCash)) / 1000);
    const f = frame({w, h, m: {t: 28, r: 12, b: 38, l: narrow ? 48 : 50},
      x: {min: 0.5, max: inputs.horizon + 0.5, ticks: narrow ? [1, 5, 10, 15, 20] : [1, 5, 10, 15, 20], title: 'Year from the filed base'},
      y: {min: 0, max: yMaxB, ticks: [0, yMaxB / 2, yMaxB], fmt: (v) => '$' + num(v), title: 'US$ billions per year'}});
    const bw = (f.sx(1) - f.sx(0)) * 0.72;
    let b = '';
    const rentEnd = Math.min(inputs.rentYears, inputs.horizon), fadeEnd = Math.min(inputs.rentYears + inputs.fadeYears, inputs.horizon);
    if (rentEnd > 0) b += `<rect class="wa-soft" x="${r1(f.sx(0.5))}" y="${f.m.t}" width="${r1(f.sx(rentEnd + 0.5) - f.sx(0.5))}" height="${h - f.m.b - f.m.t}"/>`;
    if (fadeEnd > rentEnd) b += `<rect class="rl-fade" x="${r1(f.sx(rentEnd + 0.5))}" y="${f.m.t}" width="${r1(f.sx(fadeEnd + 0.5) - f.sx(rentEnd + 0.5))}" height="${h - f.m.b - f.m.t}"/>`;
    b += f.axes;
    for (const r of out.rows) {
      const x = f.sx(r.year) - bw / 2;
      const yD = f.sy(r.distributableCash / 1000), yP = f.sy(r.presentValue / 1000);
      b += `<rect class="wa-f2" x="${r1(x)}" y="${r1(yD)}" width="${r1(bw)}" height="${r1(h - f.m.b - yD)}"/>`;
      b += `<rect class="wa-f1" x="${r1(x + bw * 0.2)}" y="${r1(yP)}" width="${r1(bw * 0.6)}" height="${r1(h - f.m.b - yP)}"/>`;
    }
    const tag = (x, t) => `<text class="wa-m" x="${r1(x + 3)}" y="${f.m.t + 11}">${esc(t)}</text>`;
    if (rentEnd > 0) b += tag(f.sx(0.5), narrow ? 'Rent' : 'Excess margin');
    if (fadeEnd > rentEnd) b += tag(f.sx(rentEnd + 0.5), 'Fade');
    if (fadeEnd < inputs.horizon) b += tag(f.sx(fadeEnd + 0.5), narrow ? 'Compet.' : 'Competitive margin');
    b += `<g transform="translate(${w - (narrow ? 176 : 230)},${f.m.t - 22})"><rect class="wa-f2" width="9" height="9"/><text class="wa-s" x="13" y="8.5">Distributed</text><rect class="wa-f1" x="90" width="9" height="9"/><text class="wa-s" x="103" y="8.5">Present value</text></g>`;
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}

/* ---------- Gold delivery ---------- */
export function goldChart(inputs) {
  const out = goldDelivery(inputs);
  const share = out.mineFlowShare;
  const label = `Horizontal bars in kilograms per year. The illustrative delivery, annualized over ${num(inputs.deliveryWindowYears, 1)} years, is ${num(out.annualizedDeliveryKg)} kilograms per year, ${pct(share, 1)} of the estimated 2025 world mine flow of 3,300,000 kilograms.`;
  return both((w, narrow) => {
    const h = narrow ? 120 : 92;
    const l = narrow ? 12 : 190, rr = w - (narrow ? 12 : 90);
    const mx = Math.max(inputs.mineFlowKg, out.annualizedDeliveryKg);
    const sx = scale(0, mx, l, rr);
    const bar = (y, v, text, cls, valueText) => (narrow
      ? `<text class="wa-s" x="${l}" y="${y - 4}">${esc(text)}</text>`
      : `<text class="wa-s" x="${l - 8}" y="${y + 12}" text-anchor="end">${esc(text)}</text>`)
      + `<rect class="wa-track" x="${l}" y="${y}" width="${r1(rr - l)}" height="16" rx="2"/>`
      + `<rect class="${cls}" x="${l}" y="${y}" width="${r1(Math.max(1.5, sx(v) - l))}" height="16" rx="2"/>`
      + `<text class="wa-v" x="${r1(narrow ? rr : Math.min(sx(v), rr) + 6)}" y="${y + 12}" text-anchor="${narrow ? 'end' : 'start'}"${narrow ? ' dy="-17"' : ''}>${esc(valueText)}</text>`;
    let b = bar(narrow ? 24 : 14, inputs.mineFlowKg, 'Observed 2025 world mine flow', 'wa-f3', '3.30M kg/yr');
    b += bar(narrow ? 76 : 48, out.annualizedDeliveryKg, 'Illustrative delivery, annualized', 'wa-f1', `${num(out.annualizedDeliveryKg / 1e6, 2)}M kg/yr`);
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}

/* ---------- Property components ---------- */
export function propertyChart({landShare, structureCostFactor, landValueFactor, market}) {
  const out = propertyComponents({landShare, structureCostFactor, landValueFactor});
  const label = `Stacked horizontal bars of relative property value for ${market}. Before: land ${pct(landShare, 1)}, structures ${pct(1 - landShare, 1)}. After the assumed repricing: land ${num(out.land, 3)}, structures ${num(out.structures, 3)}, total ${num(out.relativeValue, 3)} of the starting value.`;
  return both((w, narrow) => {
    const h = narrow ? 156 : 118;
    const l = narrow ? 12 : 120, rr = w - (narrow ? 12 : 64);
    const mx = Math.max(1, out.relativeValue);
    const sx = scale(0, mx <= 1 ? 1 : niceMax(mx), l, rr);
    const row = (y, landV, strV, text) => {
      const xl = sx(landV), xs = sx(landV + strV);
      return (narrow ? `<text class="wa-s" x="${l}" y="${y - 5}">${esc(text)}</text>` : `<text class="wa-s" x="${l - 8}" y="${y + 13}" text-anchor="end">${esc(text)}</text>`)
        + `<rect class="wa-f1" x="${l}" y="${y}" width="${r1(Math.max(0, xl - l))}" height="18"/>`
        + `<rect class="wa-f2" x="${r1(xl)}" y="${y}" width="${r1(Math.max(0, xs - xl))}" height="18"/>`
        + `<text class="wa-v" x="${r1(xs + 6)}" y="${y + 13}">${esc(num(landV + strV, 3))}</text>`;
    };
    const one = sx(1);
    let b = `<line class="wa-axis" x1="${r1(one)}" x2="${r1(one)}" y1="${narrow ? 12 : 4}" y2="${narrow ? 120 : 82}" stroke-dasharray="3 3"/><text class="wa-m" x="${r1(one)}" y="${narrow ? 134 : 96}" text-anchor="middle">1.0 = starting value</text>`;
    b += row(narrow ? 26 : 10, landShare, 1 - landShare, 'Before');
    b += row(narrow ? 82 : 50, out.land, out.structures, 'After repricing');
    const ly = narrow ? 146 : 112;
    b += `<g transform="translate(${l},${ly - 8})"><rect class="wa-f1" width="9" height="9"/><text class="wa-s" x="13" y="8.5">Land</text><rect class="wa-f2" x="54" width="9" height="9"/><text class="wa-s" x="67" y="8.5">Structures</text></g>`;
    return svg({w, h, label, cls: narrow ? 'wa-narrow' : 'wa-wide', body: b});
  }, label);
}
