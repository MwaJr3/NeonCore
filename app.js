import { getPasswordStrength, normalizeCallsign, validateLoginField, validateSignUpField } from './validation.js';

const signupForm = document.querySelector('#signup-form');
const loginForm = document.querySelector('#login-form');
const panel = document.querySelector('#auth-panel');
const modeSwitch = document.querySelector('#mode-switch');
const modeSwitchCopy = document.querySelector('#mode-switch-copy');
const modeTitle = document.querySelector('#mode-title');
const modeNote = document.querySelector('#mode-note');
const formView = document.querySelector('#form-view');
const successView = document.querySelector('#success-view');
const successTitle = document.querySelector('#success-title');
const successEyebrow = document.querySelector('#success-eyebrow');
const successCopy = document.querySelector('#success-copy');
const operatorName = document.querySelector('#operator-name');
const mobileOperatorName = document.querySelector('#mobile-operator-name');
const readyCount = document.querySelector('#ready-count');
const mobileReadyCount = document.querySelector('#mobile-ready-count');
const meter = document.querySelector('#strength-meter');
const strengthLabel = document.querySelector('#strength-label');
const legalDialog = document.querySelector('#legal-dialog');
const legalTitle = document.querySelector('#legal-title');

const signupFields = {
  callsign: document.querySelector('#callsign'),
  email: document.querySelector('#signup-email'),
  password: document.querySelector('#signup-password'),
  confirm: document.querySelector('#confirm-password'),
  terms: document.querySelector('#terms'),
};
const loginFields = {
  email: document.querySelector('#login-email'),
  password: document.querySelector('#login-password'),
};
const signupUi = {
  callsign: { input: signupFields.callsign, error: document.querySelector('#callsign-error'), group: document.querySelector('[data-field="callsign"]') },
  email: { input: signupFields.email, error: document.querySelector('#signup-email-error'), group: document.querySelector('#signup-form [data-field="email"]') },
  password: { input: signupFields.password, error: document.querySelector('#signup-password-error'), group: document.querySelector('#signup-form [data-field="password"]') },
  confirm: { input: signupFields.confirm, error: document.querySelector('#confirm-password-error'), group: document.querySelector('[data-field="confirm"]') },
};
const loginUi = {
  email: { input: loginFields.email, error: document.querySelector('#login-email-error'), group: document.querySelector('#login-form [data-field="login-email"]') },
  password: { input: loginFields.password, error: document.querySelector('#login-password-error'), group: document.querySelector('#login-form [data-field="login-password"]') },
};

let mode = 'signup';
let termsSubmitted = false;
let successTimer;
let lastStrength = '';
const touchedSignup = new Set();
const touchedLogin = new Set();

function signupValues() {
  return {
    callsign: signupFields.callsign.value,
    email: signupFields.email.value,
    password: signupFields.password.value,
    confirm: signupFields.confirm.value,
    terms: signupFields.terms.checked,
  };
}

function loginValues() {
  return { email: loginFields.email.value, password: loginFields.password.value };
}

function getError(formMode, field, values) {
  return formMode === 'signup'
    ? validateSignUpField(field, values[field], values)
    : validateLoginField(field, values[field]);
}

function hasFieldValue(field, value) {
  if (field === 'terms') return Boolean(value);
  if (field === 'password' || field === 'confirm') return String(value ?? '').length > 0;
  return Boolean(String(value ?? '').trim());
}

function updateField(ui, error, isChecked) {
  const { input, error: errorElement, group } = ui;
  errorElement.textContent = error;
  input.setAttribute('aria-invalid', String(Boolean(error)));
  group.classList.toggle('is-invalid', Boolean(error));
  const isPassword = ['signup-password', 'confirm-password', 'login-password'].includes(input.id);
  const hasValue = isPassword ? input.value.length > 0 : Boolean(input.value.trim());
  group.classList.toggle('is-valid', isChecked && !error && hasValue);
}

function validateOne(formMode, field, { force = false } = {}) {
  const values = formMode === 'signup' ? signupValues() : loginValues();
  const ui = (formMode === 'signup' ? signupUi : loginUi)[field];
  const inputValue = values[field];
  if (!ui) return '';
  const hasValue = hasFieldValue(field, inputValue);
  const isChecked = force || (formMode === 'signup' ? touchedSignup.has(field) : touchedLogin.has(field));
  if (!isChecked && !hasValue) {
    updateField(ui, '', false);
    return '';
  }
  const error = getError(formMode, field, values);
  updateField(ui, error, isChecked || hasValue);
  return error;
}

function updateTermsError(force = false) {
  const row = document.querySelector('.terms-row');
  const errorNode = document.querySelector('#terms-error');
  const shouldShow = force || termsSubmitted;
  const error = shouldShow && !signupFields.terms.checked
    ? validateSignUpField('terms', false, signupValues())
    : '';
  errorNode.textContent = error;
  row.classList.toggle('is-invalid', Boolean(error));
  signupFields.terms.setAttribute('aria-invalid', String(Boolean(error)));
  return error;
}

function refreshMeter() {
  const strength = getPasswordStrength(signupFields.password.value);
  meter.dataset.strength = String(strength.score);
  meter.setAttribute('aria-valuenow', String(strength.score));
  meter.setAttribute('aria-valuetext', strength.valueText);
  strengthLabel.textContent = strength.label;
  strengthLabel.dataset.strength = String(strength.score);
  if (strength.label && strength.label !== lastStrength) {
    document.querySelector('#password-hint').setAttribute('aria-label', `Password strength: ${strength.label}. At least 8 characters.`);
  }
  lastStrength = strength.label;
}

function updateReadout() {
  const values = signupValues();
  const fields = ['callsign', 'email', 'password', 'confirm'];
  const fieldStatuses = {};
  fields.forEach((field) => {
    const ui = signupUi[field];
    const hasValue = hasFieldValue(field, values[field]);
    const error = hasValue ? validateSignUpField(field, values[field], values) : '';
    fieldStatuses[field] = !hasValue ? 'pending' : (error ? 'invalid' : 'ready');
  });
  fieldStatuses.terms = values.terms ? 'ready' : 'required';
  const ready = Object.values(fieldStatuses).filter((status) => status === 'ready').length;
  const total = mode === 'signup' ? 5 : 2;
  const displayedReady = mode === 'signup' ? ready : loginReadyCount();

  readyCount.textContent = `${displayedReady}/${total}`;
  mobileReadyCount.textContent = `${displayedReady}/${total} ready`;
  const callsign = normalizeCallsign(values.callsign);
  const loginTag = loginValues().email.split('@')[0].trim();
  const displayedName = mode === 'login' ? (loginTag || 'Unassigned') : (callsign || 'Unassigned');
  operatorName.textContent = displayedName;
  operatorName.classList.toggle('has-name', Boolean(callsign));
  mobileOperatorName.textContent = displayedName;

  Object.entries(fieldStatuses).forEach(([field, status]) => {
    const output = document.querySelector(`#status-${field}`);
    if (!output) return;
    output.textContent = status === 'ready' ? 'Ready' : status === 'invalid' ? 'Invalid' : status === 'required' ? 'Required' : 'Pending';
    output.dataset.status = status;
  });

  document.querySelectorAll('.checklist li').forEach((item) => {
    const label = item.querySelector('.check-label')?.textContent?.toLowerCase();
    item.hidden = mode === 'login' && !['email', 'password'].includes(label);
    if (mode === 'login' && ['email', 'password'].includes(label)) {
      const field = label === 'email' ? 'email' : 'password';
      const value = loginValues()[field];
      const isValid = field === 'email' ? !validateLoginField(field, value) : Boolean(value);
      const has = Boolean(String(value).trim());
      const status = isValid ? 'ready' : has ? 'invalid' : 'pending';
      const output = document.querySelector(`#status-${field}`);
      output.textContent = status === 'ready' ? 'Ready' : status === 'invalid' ? 'Invalid' : 'Pending';
      output.dataset.status = status;
    }
  });
  document.querySelector('.checklist').setAttribute('aria-label', mode === 'signup' ? 'Identity field status' : 'Login status');
}

function loginReadyCount() {
  const values = loginValues();
  return Number(!validateLoginField('email', values.email)) + Number(Boolean(values.password));
}

function getFirstError(formMode, errors) {
  const order = formMode === 'signup' ? ['callsign', 'email', 'password', 'confirm', 'terms'] : ['email', 'password'];
  return order.find((field) => errors[field]);
}

function animateInvalidSubmit() {
  panel.classList.remove('shake');
  // Force a reflow so a repeated failed submit restarts the short shake.
  void panel.offsetWidth;
  panel.classList.add('shake');
  panel.addEventListener('animationend', () => panel.classList.remove('shake'), { once: true });
}

function setSubmitting(form, submitting) {
  const button = form.querySelector('.submit-button');
  const label = button.querySelector('.button-label');
  form.querySelectorAll('input, button').forEach((control) => {
    control.disabled = submitting;
  });
  button.disabled = submitting;
  button.classList.toggle('is-loading', submitting);
  form.setAttribute('aria-busy', String(submitting));
  if (submitting) {
    form.dataset.idleLabel = label.textContent;
    label.textContent = 'Transmitting_';
  } else {
    label.textContent = form.dataset.idleLabel || (form === signupForm ? 'Initialize account' : 'Access account');
    document.querySelector(`#${form === signupForm ? 'signup' : 'login'}-submit-status`).textContent = '';
  }
  if (modeSwitch) modeSwitch.disabled = submitting;
}

function hidePasswordValues(form) {
  form.querySelectorAll('[data-password-toggle]').forEach((button) => {
    const input = document.getElementById(button.dataset.passwordToggle);
    if (input) input.type = 'password';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', button.dataset.passwordToggle === 'confirm-password' ? 'Show confirmation password' : 'Show password');
    button.querySelector('img').src = '/assets/images/icon-eye.svg';
  });
}

function finishSuccess(formMode) {
  clearTimeout(successTimer);
  formView.hidden = true;
  successView.hidden = false;
  if (formMode === 'signup') {
    successEyebrow.textContent = 'Handshake complete';
    successTitle.textContent = 'Identity initialized.';
    successCopy.textContent = `${normalizeCallsign(signupFields.callsign.value) || 'Operator'}, your operator slot is ready. Welcome to the Nexus.`;
  } else {
    successEyebrow.textContent = 'Access handshake complete';
    successTitle.textContent = 'Session initialized.';
    successCopy.textContent = 'Your local demo session is ready. No credentials were checked or transmitted.';
  }
  updateReadout();
  requestAnimationFrame(() => successTitle.focus());
}

function handleSubmit(formMode, form, event) {
  event.preventDefault();
  if (form.getAttribute('aria-busy') === 'true') return;

  const fieldOrder = formMode === 'signup' ? ['callsign', 'email', 'password', 'confirm'] : ['email', 'password'];
  const values = formMode === 'signup' ? signupValues() : loginValues();
  const errors = {};
  fieldOrder.forEach((field) => {
    if (formMode === 'signup') touchedSignup.add(field);
    else touchedLogin.add(field);
    errors[field] = getError(formMode, field, values);
    validateOne(formMode, field, { force: true });
  });
  if (formMode === 'signup') {
    termsSubmitted = true;
    errors.terms = updateTermsError(true);
  }

  const invalidCount = Object.values(errors).filter(Boolean).length;
  if (invalidCount) {
    const announcement = document.querySelector(`#${formMode === 'signup' ? 'signup' : 'login'}-announcement`);
    announcement.textContent = `${invalidCount} ${invalidCount === 1 ? 'field needs' : 'fields need'} attention.`;
    updateReadout();
    animateInvalidSubmit();
    const first = getFirstError(formMode, errors);
    const firstInput = first === 'terms' ? signupFields.terms : (formMode === 'signup' ? signupUi : loginUi)[first]?.input;
    firstInput?.focus();
    return;
  }

  document.querySelector(`#${formMode === 'signup' ? 'signup' : 'login'}-announcement`).textContent = '';
  hidePasswordValues(form);
  setSubmitting(form, true);
  document.querySelector(`#${formMode === 'signup' ? 'signup' : 'login'}-submit-status`).textContent = 'Transmitting. Please wait while the local demo completes.';
  if (formMode === 'signup') document.querySelector('#signup-caps').hidden = true;
  else document.querySelector('#login-caps').hidden = true;
  successTimer = window.setTimeout(() => {
    setSubmitting(form, false);
    finishSuccess(formMode);
  }, 1250);
}

function clearFormPresentation(form) {
  form.querySelectorAll('.field-error').forEach((error) => { error.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((input) => input.setAttribute('aria-invalid', 'false'));
  form.querySelectorAll('.field-group').forEach((group) => group.classList.remove('is-invalid', 'is-valid'));
  form.querySelectorAll('.terms-row').forEach((row) => row.classList.remove('is-invalid'));
  form.querySelectorAll('.caps-warning').forEach((warning) => { warning.hidden = true; });
}

function setMode(nextMode) {
  if (mode === nextMode || formView.hidden) return;
  mode = nextMode;
  signupForm.hidden = mode !== 'signup';
  loginForm.hidden = mode !== 'login';
  modeTitle.textContent = mode === 'signup' ? 'New operator' : 'Operator login';
  modeNote.textContent = mode === 'signup' ? 'All fields required' : 'Secure session required';
  modeSwitchCopy.textContent = mode === 'signup' ? 'Already an operator?' : 'New to the network?';
  modeSwitch.textContent = mode === 'signup' ? 'Log in' : 'Create account';
  modeSwitch.setAttribute('aria-pressed', String(mode === 'login'));
  clearFormPresentation(signupForm);
  clearFormPresentation(loginForm);
  updateReadout();
}

function onFormInput(formMode, field) {
  const touched = formMode === 'signup' ? touchedSignup : touchedLogin;
  if (touched.has(field)) validateOne(formMode, field);
  if (formMode === 'signup' && field === 'password' && touchedSignup.has('confirm')) validateOne('signup', 'confirm');
  refreshMeter();
  updateReadout();
}

function showCapsWarning(event) {
  const input = event.currentTarget;
  const warning = document.querySelector(`#${input.id === 'signup-password' ? 'signup-caps' : input.id === 'confirm-password' ? 'confirm-caps' : 'login-caps'}`);
  const active = event.getModifierState?.('CapsLock') ?? false;
  warning.hidden = !active;
}

signupForm.addEventListener('submit', (event) => handleSubmit('signup', signupForm, event));
loginForm.addEventListener('submit', (event) => handleSubmit('login', loginForm, event));
modeSwitch.addEventListener('click', () => setMode(mode === 'signup' ? 'login' : 'signup'));

Object.entries(signupUi).forEach(([field, ui]) => {
  ui.input.addEventListener('input', () => onFormInput('signup', field));
  ui.input.addEventListener('blur', () => {
    if (String(ui.input.value).trim()) {
      touchedSignup.add(field);
      validateOne('signup', field);
    }
    updateReadout();
  });
});
Object.entries(loginUi).forEach(([field, ui]) => {
  ui.input.addEventListener('input', () => onFormInput('login', field));
  ui.input.addEventListener('blur', () => {
    if (String(ui.input.value).trim()) {
      touchedLogin.add(field);
      validateOne('login', field);
    }
    updateReadout();
  });
});

signupFields.terms.addEventListener('change', () => {
  if (termsSubmitted) updateTermsError();
  updateReadout();
});
[signupFields.password, signupFields.confirm, loginFields.password].forEach((input) => {
  input.addEventListener('keydown', showCapsWarning);
  input.addEventListener('keyup', showCapsWarning);
  input.addEventListener('blur', (event) => {
    const warning = document.querySelector(`#${event.currentTarget.id === 'signup-password' ? 'signup-caps' : event.currentTarget.id === 'confirm-password' ? 'confirm-caps' : 'login-caps'}`);
    warning.hidden = true;
  });
});

document.querySelectorAll('[data-password-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.passwordToggle);
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    const label = button.dataset.passwordToggle === 'confirm-password' ? 'confirmation password' : 'password';
    button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${label}`);
    button.querySelector('img').src = visible ? '/assets/images/icon-eye-off.svg' : '/assets/images/icon-eye.svg';
  });
});

document.querySelectorAll('[data-legal]').forEach((button) => {
  button.addEventListener('click', () => {
    legalTitle.textContent = button.dataset.legal === 'terms' ? 'Network terms' : 'Privacy protocol';
    legalDialog.showModal();
  });
});

refreshMeter();
updateReadout();
