import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims, coerces the port and rejects an invalid one', () => {
  assert.equal(normalizeConfig({ host: ' 10.0.0.2 ', port: '17482' }).host, '10.0.0.2');
  assert.equal(normalizeConfig({ port: '17482' }).port, 17482);
  assert.equal(normalizeConfig({ port: 'abc' }).port, 17481);
  assert.equal(normalizeConfig({ port: 70000 }).port, 17481);
});
