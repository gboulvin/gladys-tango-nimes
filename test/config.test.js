import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and trims texts', () => {
  const config = normalizeConfig({ lines: ' T1,T2 ', alerts_url: '' });
  assert.equal(config.lines, 'T1,T2');
  assert.equal(config.alerts_url, '', 'an empty URL disables the feed');
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
});
