/* Run: node writing/manufacturing-predictability-assets/explorer.test.js */
'use strict';
const assert = require('node:assert/strict');
const { compute } = require('./explorer.js');
assert.deepEqual(compute(4).raw, [45,45,45,46,46,44,44,45]);
for (let k = 0; k <= 24; k++) {
  const s = compute(k);
  assert.equal(s.n, 3 + k);
  assert.equal(s.m, 3);
  assert.deepEqual(s.raw.filter((p, i, a) => i === 0 || p !== a[i-1]), s.events);
  assert.ok(Math.abs(s.eventRmse / s.rawRmse - s.ratio) < 1e-12);
  assert.equal(s.eventDirection, 0);
  assert.ok(Math.abs(s.rawDirection - k / (3 + k)) < 1e-12);
}
assert.equal(compute(0).ratio, 1);
assert.equal(compute(24).ratio, 3);
assert.equal(compute(-1).flat, 0);
assert.equal(compute(25).flat, 24);
assert.equal(compute(NaN).flat, 0);
console.log('Persistence explorer: 25 configurations and input boundaries pass.');
