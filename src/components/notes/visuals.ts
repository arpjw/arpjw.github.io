import { bellmanSweep, discountedRewards, planPath, waypoints } from './models';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const figures = [...document.querySelectorAll<HTMLElement>('[data-visual]')];
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-seen');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.3 });

figures.forEach(figure => {
  observer.observe(figure);
  const result = figure.querySelector<HTMLOutputElement>('[data-result]');
  const description = figure.querySelector('svg title');
  function describe(text: string) { if (description) description.textContent = text; }
  figure.querySelector<HTMLElement>('[data-controls]')?.removeAttribute('hidden');

  if (figure.dataset.visual === 'discount') {
    const input = figure.querySelector<HTMLInputElement>('input');
    input?.addEventListener('input', () => {
      const gamma = Number(input.value);
      const values = discountedRewards(gamma);
      figure.querySelector('[data-gamma]')!.textContent = gamma.toFixed(2);
      values.forEach((value, index) => {
        const bar = figure.querySelector(`[data-bar="${index}"]`)!;
        bar.setAttribute('y', String(160 - value * 56));
        bar.setAttribute('height', String(value * 56 || 1));
        figure.querySelector(`[data-value="${index}"]`)!.textContent = value.toFixed(2);
      });
      const total = values.reduce((a,b) => a+b,0).toFixed(2);
      if (result) result.textContent = `Return ${total}`;
      describe(`Discount γ = ${gamma.toFixed(2)}. Contributions: ${values.map(v => v.toFixed(2)).join(', ')}. Return ${total}.`);
    });
  }

  if (figure.dataset.visual === 'bellman') {
    let values = [0, 0, 0, 0, 0];
    let sweep = 0;
    const step = figure.querySelector<HTMLButtonElement>('[data-step]')!;
    const render = () => {
      values.forEach((value, index) => {
        figure.querySelector(`[data-chain-value="${index}"]`)!.textContent = value.toFixed(2);
        const bar = figure.querySelector(`[data-value-bar="${index}"]`)!;
        bar.setAttribute('y', String(147 - value * 40));
        bar.setAttribute('height', String(value * 40));
      });
      step.disabled = sweep === 4;
      if (result) result.textContent = `Sweep ${sweep} / 4`;
      describe(`After ${sweep} synchronous backups, values are ${values.map(v => v.toFixed(3)).join(', ')}. The final state is terminal.`);
    };
    step.addEventListener('click', () => { if (sweep < 4) { values = bellmanSweep(values); sweep++; render(); } });
    figure.querySelector('[data-reset]')?.addEventListener('click', () => { values = [0, 0, 0, 0, 0]; sweep = 0; render(); });
  }

  if (figure.dataset.visual === 'planning') {
    let position = 0;
    const step = figure.querySelector<HTMLButtonElement>('[data-step]')!;
    const render = () => {
      const [x,y] = waypoints[position];
      const dot = figure.querySelector('[data-position]')!;
      dot.setAttribute('cx', String(x)); dot.setAttribute('cy', String(y));
      figure.querySelector('[data-plan]')!.setAttribute('d', planPath(position));
      figure.querySelectorAll<SVGPathElement>('[data-candidate]').forEach(path => {
        path.setAttribute('d', planPath(position, Number(path.dataset.candidate)));
      });
      figure.querySelector('[data-next]')!.setAttribute('d', position < 5 ? `M${x} ${y}L${waypoints[position+1].join(' ')}` : `M${x} ${y}`);
      figure.querySelector('[data-history]')!.setAttribute('d', waypoints.slice(0,position+1).map(([px,py],i) => `${i ? 'L' : 'M'}${px} ${py}`).join(' '));
      step.disabled = position === 5;
      if (result) result.textContent = position === 5 ? 'Goal reached · 5 / 5' : `Observation ${position} / 5`;
      describe(position === 5 ? 'The schematic agent has reached the goal after five actions.' : `Observation ${position} of 5. One next action is selected; the remaining path is a provisional plan.`);
    };
    step.addEventListener('click', () => { if(position < 5) { position++; render(); } });
    figure.querySelector('[data-reset]')?.addEventListener('click', () => { position = 0; render(); });
  }

  if (figure.dataset.visual === 'hindsight') {
    figure.querySelectorAll<HTMLButtonElement>('[data-goal-choice]').forEach(button => {
      button.addEventListener('click', () => {
        const achieved = button.dataset.goalChoice === 'achieved';
        figure.querySelectorAll('[data-goal-choice]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
        const goal = figure.querySelector('[data-goal]')!;
        goal.setAttribute('cx', achieved ? '318' : '459'); goal.setAttribute('cy', achieved ? '96' : '52');
        if (result) result.textContent = achieved ? 'Reward 0 · success' : 'Reward −1';
        describe(achieved ? 'Achieved endpoint selected as goal. Same trajectory, final reward zero: success for the relabeled goal.' : 'Original goal selected. The trajectory stops short, so its final reward is minus one.');
      });
    });
  }

  const replay = figure.querySelector<HTMLButtonElement>('[data-replay]');
  if (replay) {
    const syncReplay = () => {
      replay.disabled = motion.matches;
      replay.textContent = motion.matches ? 'Motion reduced' : 'Trace one update ↗';
      if (motion.matches) figure.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    };
    syncReplay();
    motion.addEventListener('change', syncReplay);
    replay.addEventListener('click', () => {
      if (motion.matches) return;
      figure.classList.remove('is-seen');
      // Flush the previous animation state so a deliberate replay restarts it.
      void figure.offsetWidth;
      figure.classList.add('is-seen');
    });
  }
});
