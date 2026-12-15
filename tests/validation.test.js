import test from 'node:test';
import assert from 'node:assert/strict';
import { getPasswordStrength, normalizeCallsign, validateLoginField, validateSignUpField } from '../validation.js';

test('callsigns are trimmed and constrained to 3–20 safe characters', () => {
  assert.equal(normalizeCallsign('  Vortex_07  '), 'Vortex_07');
  assert.equal(validateSignUpField('callsign', '   '), 'Enter a callsign.');
  assert.equal(validateSignUpField('callsign', 'ab'), 'Use 3–20 characters.');
  assert.match(validateSignUpField('callsign', 'player name'), /letters, numbers/);
  assert.equal(validateSignUpField('callsign', 'Vortex-07'), '');
});

test('email is required and must have a valid basic format', () => {
  assert.equal(validateSignUpField('email', ''), 'Enter your email address.');
  assert.equal(validateSignUpField('email', 'pilot@'), 'Enter a valid email address.');
  assert.equal(validateSignUpField('email', 'pilot@example.gg'), '');
});

test('password strength follows length and character diversity rules', () => {
  assert.deepEqual(getPasswordStrength(''), { score: 0, label: '', valueText: 'No password entered' });
  assert.equal(getPasswordStrength('short').label, 'Weak');
  assert.equal(getPasswordStrength('neoncore').label, 'Weak');
  assert.equal(getPasswordStrength('neoncore99').label, 'Fair');
  assert.equal(getPasswordStrength('Neoncore99').label, 'Good');
  assert.equal(getPasswordStrength('Tr4nsm1t!Nexus').label, 'Strong');
});

test('signup enforces minimum password length, matching confirmation, and terms', () => {
  const values = { password: 'abc12345', confirm: 'different', terms: false };
  assert.equal(validateSignUpField('password', 'abc1234'), 'Use at least 8 characters.');
  assert.equal(validateSignUpField('confirm', values.confirm, values), 'Passwords do not match.');
  assert.equal(validateSignUpField('terms', false, values), 'Accept the terms to initialize your account.');
  assert.equal(validateSignUpField('confirm', 'abc12345', { ...values, confirm: 'abc12345' }), '');
});

test('login requires valid email and non-empty password without signup-only constraints', () => {
  assert.equal(validateLoginField('email', 'not-an-email'), 'Enter a valid email address.');
  assert.equal(validateLoginField('password', ''), 'Enter your password.');
  assert.equal(validateLoginField('password', 'x'), '');
});
