/** Pure arithmetic kernels for the essay. No network calls, UI, or forecast updates. */
const finite = (name, value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
};
const range = (name, value, min, max) => {
  finite(name, value);
  if (value < min || value > max) throw new RangeError(`${name} must be in [${min}, ${max}]`);
};
const positive = (name, value) => {
  finite(name, value); if (value <= 0) throw new RangeError(`${name} must be positive`);
};
const integer = (name, value, min, max) => {
  range(name, value, min, max); if (!Number.isInteger(value)) throw new RangeError(`${name} must be an integer`);
};

export function amdahl({automatableShare, taskSpeedup}) {
  range('automatableShare', automatableShare, 0, 1); positive('taskSpeedup', taskSpeedup);
  return {totalSpeedup: 1 / (1 - automatableShare + automatableShare / taskSpeedup),
    asymptoticSpeedup: automatableShare === 1 ? null : 1 / (1 - automatableShare)};
}

export function revenueMeasures({initialMonthly, annualGrowth, months = 12}) {
  positive('initialMonthly', initialMonthly); finite('annualGrowth', annualGrowth);
  if (annualGrowth <= -1) throw new RangeError('annualGrowth must exceed -1');
  integer('months', months, 1, 120);
  const factor = (1 + annualGrowth) ** (1 / 12);
  const rows = Array.from({length: months}, (_, k) => ({month: k + 1, recognized: initialMonthly * factor ** (k + 1)}));
  return {recognizedOverPeriod: rows.reduce((sum, r) => sum + r.recognized, 0),
    exitAnnualizedRunRate: 12 * rows.at(-1).recognized, months, rows};
}

export function agentModes({n, rho, pSuccess, commonMode}) {
  integer('n', n, 1, 100000); range('rho', rho, 0, 1);
  range('pSuccess', pSuccess, 0, 1); range('commonMode', commonMode, 0, 1);
  return {effectiveN: n / (1 + (n - 1) * rho),
    searchSuccess: commonMode * pSuccess + (1 - commonMode) * (1 - (1 - pSuccess) ** n),
    searchLimit: commonMode * pSuccess + (1 - commonMode) * (pSuccess > 0 ? 1 : 0)};
}

export function rsiBottleneck({automatableStart, relaxRate, capitalGrowth, energyGrowth, lagYears, years = 10, dt = 0.25, maxAutomatable = 0.99}) {
  range('automatableStart', automatableStart, 0, 0.99); range('maxAutomatable', maxAutomatable, automatableStart, 0.999999);
  range('relaxRate', relaxRate, 0, 10); range('capitalGrowth', capitalGrowth, 0, 10);
  range('energyGrowth', energyGrowth, 0, 10); range('lagYears', lagYears, 0, 100);
  integer('years', years, 1, 100); positive('dt', dt);
  if (dt > years || Math.abs(years / dt - Math.round(years / dt)) > 1e-9) throw new RangeError('dt must evenly divide years');
  let capability = 1; const rows = [], floor = 1 - maxAutomatable;
  for (let step = 0; step <= Math.round(years / dt); step++) {
    const year = step * dt;
    const unautomated = floor + (1 - automatableStart - floor) * Math.exp(-relaxRate * year);
    const automatableShare = 1 - unautomated;
    const time = Math.max(0, year - lagYears);
    const ceiling = Math.min(2 * (1 + capitalGrowth) ** time, 2 * (1 + energyGrowth) ** time);
    const productivity = 1 / (1 - automatableShare + automatableShare / capability);
    if (step) capability = Math.min(ceiling, capability * Math.exp(0.25 * productivity * dt));
    rows.push({year, automatableShare, capabilityIndex: capability, resourceCeiling: ceiling, researchProductivity: productivity});
  }
  return rows;
}

export function propertyComponents({landShare, structureCostFactor, landValueFactor}) {
  range('landShare', landShare, 0, 1); range('structureCostFactor', structureCostFactor, 0, 10);
  range('landValueFactor', landValueFactor, 0, 10);
  const land = landShare * landValueFactor, structures = (1 - landShare) * structureCostFactor;
  return {land, structures, relativeValue: land + structures, return: land + structures - 1};
}

export function goldDelivery({deliveredKg, success, years, discount, fixedUsd, variableUsdPerKg, mineFlowKg, deliveryWindowYears = 1}) {
  positive('deliveredKg', deliveredKg); range('success', success, 0, 1); range('years', years, 0, 100);
  range('discount', discount, 0, 1); range('fixedUsd', fixedUsd, 0, Number.MAX_VALUE);
  range('variableUsdPerKg', variableUsdPerKg, 0, Number.MAX_VALUE); positive('mineFlowKg', mineFlowKg); positive('deliveryWindowYears', deliveryWindowYears);
  const totalCost = fixedUsd + deliveredKg * variableUsdPerKg;
  return {totalCostUsd: totalCost,
    breakEvenPriceUsdPerKg: success === 0 ? null : totalCost * (1 + discount) ** years / (success * deliveredKg),
    annualizedDeliveryKg: deliveredKg / deliveryWindowYears,
    mineFlowShare: deliveredKg / deliveryWindowYears / mineFlowKg};
}

export function assetReturns({startValue, endValue, years, inflation, worldWealthGrowth, alternativeReturn}) {
  positive('startValue', startValue); range('endValue', endValue, 0, Number.MAX_VALUE); positive('years', years);
  for (const [name, value] of Object.entries({inflation, worldWealthGrowth, alternativeReturn})) {
    finite(name, value); if (value <= -1) throw new RangeError(`${name} must exceed -1`);
  }
  return {nominalReturn: endValue / startValue - 1,
    realReturn: endValue / startValue / (1 + inflation) ** years - 1,
    wealthShareChange: endValue / startValue / (1 + worldWealthGrowth) ** years - 1,
    opportunityCost: startValue * (1 + alternativeReturn) ** years - endValue};
}

export function rentPath({revenue, growth, excessMargin, competitiveMargin, rentYears, fadeYears, discount, horizon = 20, returnFraction = 1}) {
  positive('revenue', revenue); finite('growth', growth); if (growth <= -1) throw new RangeError('growth must exceed -1');
  range('excessMargin', excessMargin, 0, 1); range('competitiveMargin', competitiveMargin, 0, 1);
  if (competitiveMargin > excessMargin) throw new RangeError('competitiveMargin cannot exceed excessMargin');
  integer('rentYears', rentYears, 0, 100); integer('fadeYears', fadeYears, 0, 100);
  range('discount', discount, 0, 1); integer('horizon', horizon, 1, 100); range('returnFraction', returnFraction, 0, 1);
  const rows = [];
  for (let year = 1; year <= horizon; year++) {
    const fraction = year <= rentYears ? 1 : (fadeYears === 0 ? 0 : Math.max(0, 1 - (year - rentYears) / fadeYears));
    const margin = competitiveMargin + (excessMargin - competitiveMargin) * fraction;
    const annualRevenue = revenue * (1 + growth) ** year;
    const freeCashFlow = annualRevenue * margin, distributableCash = freeCashFlow * returnFraction;
    rows.push({year, revenue: annualRevenue, margin, freeCashFlow, distributableCash, presentValue: distributableCash / (1 + discount) ** year});
  }
  return {rows, presentValueDistributableCash: rows.reduce((s, r) => s + r.presentValue, 0),
    presentValueTotalFcf: rows.reduce((s, r) => s + r.freeCashFlow / (1 + discount) ** r.year, 0), terminalValue: 0};
}
