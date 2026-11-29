// Live controls for the essay's calculators. Without JavaScript the static default figures remain.
import {CALCS, defaults} from './calcs.mjs';

const data = JSON.parse(document.getElementById('rl-data').textContent);

document.querySelectorAll('[data-calc]').forEach((figure) => {
  const calc = CALCS[figure.dataset.calc];
  if (!calc) return;
  const panel = figure.querySelector('.rl-controls');
  const state = figure.querySelector('.rl-results__state');
  const inputs = new Map();
  figure.querySelectorAll('[data-key]').forEach((input) => inputs.set(input.dataset.key, input));

  const read = () => Object.fromEntries(calc.controls.map((c) => {
    const raw = Number(inputs.get(c.key).value);
    return [c.key, c.integer || c.type === 'select' ? Math.round(raw) : raw];
  }));

  function render() {
    const values = read();
    let result;
    try {
      result = calc.compute(values, data);
    } catch (error) {
      if (state) state.textContent = 'These inputs are outside the model’s range.';
      return;
    }
    calc.controls.forEach((c) => {
      const out = figure.querySelector(`[data-show="${c.key}"]`);
      if (out && c.show) out.textContent = c.show(values[c.key]);
    });
    Object.entries(result.charts).forEach(([key, markup]) => {
      const target = figure.querySelector(`[data-chart="${key}"]`);
      if (target) target.innerHTML = markup;
    });
    Object.entries(result.outputs).forEach(([key, text]) => {
      const target = figure.querySelector(`[data-out="${key}"]`);
      if (target) target.textContent = text;
    });
    const atDefault = calc.controls.every((c) => values[c.key] === c.default);
    if (state) state.textContent = atDefault ? 'At the default assumptions' : 'At your assumptions';
  }

  inputs.forEach((input) => input.addEventListener('input', render));
  figure.querySelector('.rl-reset').addEventListener('click', () => {
    const base = defaults(figure.dataset.calc);
    inputs.forEach((input, key) => { input.value = String(base[key]); });
    render();
  });
  panel.hidden = false;
  figure.classList.add('is-live');
});
