import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APP_VERSION } from '../js/version.js';

test('APP_VERSION is a plain major.minor.patch version', () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
});
