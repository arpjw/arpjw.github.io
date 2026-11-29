/** Calculator definitions: controls, kernel adapters and reader-facing results. Shared by the static build and leopold.js. */
import {amdahl, agentModes, rsiBottleneck, revenueMeasures, rentPath, goldDelivery, propertyComponents} from './models.mjs';
import {amdahlChart, bottleneckChart, agentCharts, revenueChart, rentChart, goldChart, propertyChart, num, pct, sgnPct, times} from './charts.mjs';

const usdB = (millions, d = 1) => '$' + num(millions / 1000, d) + ' billion';
const usdT = (millions, d = 2) => '$' + num(millions / 1e6, d) + ' trillion';

export const CALCS = {
  'amdahl-bottlenecks': {
    controls: [
      {key: 'automatableShare', label: 'Share accelerated', min: 0, max: 0.99, step: 0.01, unit: 'fraction', default: 0.7, show: (v) => pct(v)},
      {key: 'taskSpeedup', label: 'Speedup of that share', min: 1, max: 1000, step: 1, unit: 'times', default: 20, show: (v) => num(v) + '×'},
      {key: 'relaxRate', label: 'Bottleneck relaxation rate', min: 0, max: 1, step: 0.05, unit: 'per year', default: 0.3, show: (v) => num(v, 2) + ' per year', group: 'Resource scenario'},
      {key: 'energyGrowth', label: 'Energy-ceiling growth', min: 0, max: 0.5, step: 0.05, unit: 'annual fraction', default: 0.1, show: (v) => pct(v) + ' a year', group: 'Resource scenario'},
      {key: 'lagYears', label: 'Resource response lag', min: 0, max: 5, step: 0.25, unit: 'years', default: 1, show: (v) => num(v, 2) + ' years', group: 'Resource scenario'}
    ],
    compute(v, data) {
      const a = amdahl({automatableShare: v.automatableShare, taskSpeedup: v.taskSpeedup});
      const inputs = {...data.bottleneck, relaxRate: v.relaxRate, energyGrowth: v.energyGrowth, lagYears: v.lagYears};
      const rows = rsiBottleneck(inputs), fixed = rsiBottleneck({...inputs, relaxRate: 0});
      return {
        charts: {amdahl: amdahlChart(v), bottleneck: bottleneckChart(inputs)},
        outputs: {
          totalSpeedup: times(a.totalSpeedup),
          asymptoticSpeedup: a.asymptoticSpeedup === null ? 'unbounded in this formula' : times(a.asymptoticSpeedup),
          relaxing: num(rows.at(-1).capabilityIndex, 2),
          persistent: num(fixed.at(-1).capabilityIndex, 2),
          binding: [rows.at(-1), fixed.at(-1)].every((x) => x.capabilityIndex >= 0.99 * x.resourceCeiling)
            ? `Both paths end at the resource ceiling (${num(rows.at(-1).resourceCeiling, 2)}), so resources, not the bottleneck, set the year-10 level.`
            : `The relaxing path ends ${times(rows.at(-1).capabilityIndex / fixed.at(-1).capabilityIndex)} above the persistent one; the ceiling is ${num(rows.at(-1).resourceCeiling, 2)}.`
        }
      };
    },
    results: [
      {key: 'totalSpeedup', label: 'Total workflow speedup', chart: 'amdahl'},
      {key: 'asymptoticSpeedup', label: 'Ceiling if the accelerated share took no time', chart: 'amdahl'},
      {key: 'relaxing', label: 'Year-10 capability index, relaxing bottleneck', chart: 'bottleneck'},
      {key: 'persistent', label: 'Year-10 capability index, persistent bottleneck', chart: 'bottleneck'},
      {key: 'binding', label: 'What limits year 10', chart: 'bottleneck', wide: true}
    ]
  },
  'agent-correlation': {
    controls: [
      {key: 'n', label: 'Agents', min: 1, max: 1000, step: 1, unit: 'count', default: 100, integer: true, show: (v) => num(v)},
      {key: 'rho', label: 'Error correlation', min: 0, max: 1, step: 0.01, unit: 'coefficient', default: 0.2, show: (v) => num(v, 2), group: 'Averaging'},
      {key: 'pSuccess', label: 'Single-agent success', min: 0, max: 1, step: 0.01, unit: 'probability', default: 0.2, show: (v) => pct(v), group: 'Search'},
      {key: 'commonMode', label: 'Shared-outcome mixture', min: 0, max: 1, step: 0.01, unit: 'fraction', default: 0.3, show: (v) => pct(v), group: 'Search'}
    ],
    compute(v) {
      const o = agentModes(v);
      return {
        charts: {agents: agentCharts(v)},
        outputs: {effectiveN: num(o.effectiveN, 2), searchSuccess: pct(o.searchSuccess, 1), searchLimit: pct(o.searchLimit, 1)}
      };
    },
    results: [
      {key: 'effectiveN', label: 'Averaging: effective independent estimates'},
      {key: 'searchSuccess', label: 'Search: chance of at least one verified success'},
      {key: 'searchLimit', label: 'Search: limit as agents grow without bound'}
    ]
  },
  'revenue-measures': {
    controls: [
      {key: 'initialMonthly', label: 'Starting monthly revenue', min: 1, max: 100, step: 1, unit: 'illustrative units', default: 10, show: (v) => num(v) + ' units'},
      {key: 'annualGrowth', label: 'Annual growth', min: -0.5, max: 3, step: 0.05, unit: 'fraction', default: 1, show: (v) => sgnPct(v, 0)}
    ],
    compute(v) {
      const o = revenueMeasures(v);
      return {
        charts: {revenue: revenueChart(v)},
        outputs: {
          recognized: num(o.recognizedOverPeriod, 1) + ' units',
          exit: num(o.exitAnnualizedRunRate, 1) + ' units',
          ratio: times(o.exitAnnualizedRunRate / o.recognizedOverPeriod)
        }
      };
    },
    results: [
      {key: 'recognized', label: 'Revenue recognized over the twelve months'},
      {key: 'exit', label: 'Exit pace: final month × 12'},
      {key: 'ratio', label: 'Exit pace ÷ recognized revenue'}
    ]
  },
  'rent-duration-dcf': {
    controls: [
      {key: 'rentYears', label: 'Years of excess margin', min: 0, max: 15, step: 1, unit: 'years', default: 5, integer: true, show: (v) => num(v) + (v === 1 ? ' year' : ' years')},
      {key: 'fadeYears', label: 'Margin fade', min: 0, max: 10, step: 1, unit: 'years', default: 5, integer: true, show: (v) => v === 0 ? 'immediate switch' : num(v) + (v === 1 ? ' year' : ' years')},
      {key: 'returnFraction', label: 'Cash returned to owners', min: 0, max: 1, step: 0.05, unit: 'fraction', default: 0.75, show: (v) => pct(v)},
      {key: 'growth', label: 'Revenue growth', min: -0.2, max: 0.5, step: 0.01, unit: 'annual fraction', default: 0.15, show: (v) => sgnPct(v, 0) + ' a year'},
      {key: 'discount', label: 'Discount rate', min: 0, max: 0.25, step: 0.01, unit: 'annual fraction', default: 0.1, show: (v) => pct(v) + ' a year'}
    ],
    compute(v, data) {
      const inputs = {...data.rent, ...v};
      const o = rentPath(inputs);
      const phase = v.fadeYears === 0
        ? `The margin switches from ${pct(inputs.excessMargin)} to the ${pct(inputs.competitiveMargin)} competitive margin immediately after year ${v.rentYears}.`
        : `The margin falls in equal steps from ${pct(inputs.excessMargin)} to ${pct(inputs.competitiveMargin)} over years ${v.rentYears + 1}–${v.rentYears + v.fadeYears}.`;
      return {
        charts: {rent: rentChart(inputs)},
        outputs: {pv: usdT(o.presentValueDistributableCash), fcf: usdT(o.presentValueTotalFcf), terminal: '$0', phase}
      };
    },
    results: [
      {key: 'pv', label: 'Present value of distributions, 20 years'},
      {key: 'fcf', label: 'Present value of all modeled free cash flow'},
      {key: 'terminal', label: 'Terminal value (fixed by construction)'},
      {key: 'phase', label: 'Margin path', wide: true}
    ]
  },
  'gold-delivery': {
    controls: [
      {key: 'deliveredKg', label: 'Delivered material', min: 1000, max: 3300000, step: 1000, unit: 'kg', default: 330000, show: (v) => num(v) + ' kg'},
      {key: 'success', label: 'Mission success', min: 0, max: 1, step: 0.01, unit: 'probability', default: 0.5, show: (v) => pct(v)},
      {key: 'years', label: 'Time to revenue', min: 0, max: 30, step: 0.5, unit: 'years', default: 8, show: (v) => num(v, 1) + ' years'},
      {key: 'deliveryWindowYears', label: 'Delivery window', min: 0.5, max: 10, step: 0.5, unit: 'years', default: 1, show: (v) => num(v, 1) + (v === 1 ? ' year' : ' years')}
    ],
    compute(v, data) {
      const inputs = {...data.gold, ...v};
      const o = goldDelivery(inputs);
      return {
        charts: {gold: goldChart(inputs)},
        outputs: {
          breakEven: o.breakEvenPriceUsdPerKg === null ? 'no finite break-even price at zero success probability' : '$' + num(o.breakEvenPriceUsdPerKg) + ' per kg',
          cost: '$' + num(o.totalCostUsd / 1e9, 2) + ' billion',
          annualized: num(o.annualizedDeliveryKg) + ' kg a year',
          share: pct(o.mineFlowShare, 1)
        }
      };
    },
    results: [
      {key: 'breakEven', label: 'Delivered price needed to break even'},
      {key: 'cost', label: 'Assumed up-front cost'},
      {key: 'annualized', label: 'Delivery, annualized over the window'},
      {key: 'share', label: 'Share of estimated 2025 world mine flow'}
    ]
  },
  'property-components': {
    controls: [
      {key: 'market', label: 'Market (FHFA, 2022)', type: 'select', default: 0},
      {key: 'structureCostFactor', label: 'Structure replacement-cost factor', min: 0, max: 2, step: 0.05, unit: 'times original', default: 0.5, show: (v) => num(v, 2) + '× original'},
      {key: 'landValueFactor', label: 'Land-value factor', min: 0, max: 2, step: 0.05, unit: 'times original', default: 1, show: (v) => num(v, 2) + '× original'}
    ],
    compute(v, data) {
      const m = data.markets[v.market];
      const o = propertyComponents({landShare: m.land_share, structureCostFactor: v.structureCostFactor, landValueFactor: v.landValueFactor});
      return {
        charts: {property: propertyChart({landShare: m.land_share, structureCostFactor: v.structureCostFactor, landValueFactor: v.landValueFactor, market: m.market})},
        outputs: {
          share: `${pct(m.land_share, 1)} (${m.market}, ${m.year})`,
          relative: num(o.relativeValue, 4) + ' of starting value',
          change: sgnPct(o.return, 2),
          parts: `land ${num(o.land, 4)} + structures ${num(o.structures, 4)}`
        }
      };
    },
    results: [
      {key: 'share', label: 'Observed land share'},
      {key: 'relative', label: 'Relative property value'},
      {key: 'change', label: 'Change from starting value'},
      {key: 'parts', label: 'Components'}
    ]
  }
};

export const defaults = (id) => Object.fromEntries(CALCS[id].controls.map((c) => [c.key, c.default]));
