/* One-step persistence on a fixed sequence of genuine price increments. */
(function () {
  'use strict';
  const events = [45, 46, 44, 45]; // integer cents, exactly represented
  const maxFlat = 24;
  function compute(extra) {
    const flat = Math.max(0, Math.min(maxFlat, Math.round(Number(extra) || 0)));
    const raw = [events[0]];
    for (let i = 0; i < events.length - 1; i++) {
      const repeats = Math.floor(flat / 3) + (i < flat % 3 ? 1 : 0);
      for (let j = 0; j < repeats; j++) raw.push(events[i]);
      raw.push(events[i + 1]);
    }
    const n = raw.length - 1;
    const m = events.length - 1;
    const squared = events.slice(1).reduce((s, p, i) => s + (p - events[i]) ** 2, 0) / 10000;
    return { raw, events: events.slice(), n, m, flat, r: m / n,
      rawRmse: Math.sqrt(squared / n), eventRmse: Math.sqrt(squared / m),
      rawDirection: flat / n, eventDirection: 0, ratio: Math.sqrt(n / m) };
  }
  // Export the deterministic calculation for a dependency-free Node check.
  if (typeof module !== 'undefined' && module.exports) module.exports = { compute };
  if (typeof document === 'undefined') return;
  const root = document.querySelector('[data-mp-explorer]');
  if (!root) return;
  const slider = root.querySelector('input[type=range]');
  const controls = root.querySelector('.mp-controls');
  const reset = root.querySelector('[data-mp-reset]');
  const ns = 'http://www.w3.org/2000/svg';
  const setText = (name, value) => { root.querySelector('[data-mp="' + name + '"]').textContent = value; };
  const pct = x => (100 * x).toFixed(1) + '%';
  const draw = (svg, series, name) => {
    const x = i => 44 + 266 * i / (series.length - 1);
    const y = p => 125 - (p - 43) * 25;
    const line = svg.querySelector('[data-price-line]');
    const points = svg.querySelector('[data-price-points]');
    line.setAttribute('points', series.map((p, i) => `${x(i)},${y(p)}`).join(' '));
    points.replaceChildren();
    series.forEach((p, i) => {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(p));
      dot.setAttribute('r', series.length > 18 ? 2.6 : 3.7);
      dot.setAttribute('class', i === 0 || p !== series[i-1] ? 'mp-dot' : 'mp-flat-dot');
      points.appendChild(dot);
    });
    svg.querySelector('[data-end-label]').textContent = String(series.length);
    svg.setAttribute('aria-label', `${name}: ${series.length} prices from ${(series[0]/100).toFixed(2)} to ${(series.at(-1)/100).toFixed(2)}; sequence ${series.map(p => (p/100).toFixed(2)).join(', ')}.`);
  };
  const render = () => {
    const s = compute(slider.value);
    setText('flat', s.flat); setText('raw-n', s.n); setText('event-n', s.m);
    setText('r', pct(s.r)); setText('raw-dir', pct(s.rawDirection)); setText('event-dir', pct(s.eventDirection));
    setText('raw-rmse', s.rawRmse.toFixed(5)); setText('event-rmse', s.eventRmse.toFixed(5));
    setText('ratio', s.ratio.toFixed(3) + '×'); setText('delta', '+' + pct(s.ratio - 1));
    draw(root.querySelector('[data-mp-chart="raw"]'), s.raw, 'Original observation grid');
    draw(root.querySelector('[data-mp-chart="events"]'), s.events, 'Price-change event grid');
  };
  slider.addEventListener('input', render);
  reset.addEventListener('click', () => { slider.value = 4; render(); slider.focus(); });
  controls.hidden = false;
  render();
})();
