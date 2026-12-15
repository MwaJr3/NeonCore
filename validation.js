const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CALLSIGN_PATTERN = /^[A-Za-z0-9_-]+$/;

export function normalizeCallsign(value) {
  return String(value ?? '').trim();
}

export function validateEmail(value) {
  const email = String(value ?? '').trim();
  if (!email) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return '';
}

export function validateSignUpField(field, value, allValues = {}) {
  const text = String(value ?? '');

  if (field === 'callsign') {
    const callsign = normalizeCallsign(text);
    if (!callsign) return 'Enter a callsign.';
    if (callsign.length < 3 || callsign.length > 20) return 'Use 3–20 characters.';
    if (!CALLSIGN_PATTERN.test(callsign)) return 'Use letters, numbers, underscores, or hyphens only.';
    return '';
  }

  if (field === 'email') return validateEmail(text);

  if (field === 'password') {
    if (!text) return 'Enter a password.';
    if (text.length < 8) return 'Use at least 8 characters.';
    return '';
  }

  if (field === 'confirm') {
    if (!text) return 'Confirm your password.';
    if (text !== String(allValues.password ?? '')) return 'Passwords do not match.';
    return '';
  }

  if (field === 'terms') return value ? '' : 'Accept the terms to initialize your account.';
  return '';
}

export function validateLoginField(field, value) {
  if (field === 'email') return validateEmail(value);
  if (field === 'password' && !String(value ?? '')) return 'Enter your password.';
  return '';
}

export function getPasswordStrength(password) {
  const value = String(password ?? '');
  if (!value) return { score: 0, label: '', valueText: 'No password entered' };
  if (value.length < 8) return { score: 1, label: 'Weak', valueText: 'Weak' };

  let score = 1; // Eight characters or more.
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  score = Math.min(score, 4);
  const label = ['', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return { score, label, valueText: label };
}
