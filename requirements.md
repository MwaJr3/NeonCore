# Product requirements

## Purpose
Build a responsive NEONCORE operator sign-up experience that closely follows the supplied desktop and mobile references, with a consistent login form. This is a client-side prototype: do not send credentials to a server or claim that an account has actually been created.

## Sign-up
- Collect callsign, email, password, password confirmation, and explicit acceptance of Terms and Privacy Policy.
- Callsign is trimmed, 3–20 characters, and accepts letters, numbers, underscore, and hyphen only.
- Email must be present and formatted as an email address.
- Password is required and must be at least 8 characters; strength is advisory and computed from the reference rules.
- Confirmation is required and must match the password.
- Each password has an independent show/hide control. Warn while Caps Lock is on.
- Validate nonempty fields on blur; after a field is checked, revalidate as it changes. Empty-field errors are shown on submit. Terms error appears on submit and clears when acceptance is checked.
- Invalid submit checks all fields, announces the number of errors, focuses the first invalid field, and briefly shakes the panel unless reduced motion is requested.
- Valid submit hides revealed passwords, disables form inputs during a short simulated loading delay, and then replaces the form with a success state focused at its heading.

## Login
- Provide a matching login form using the same field, validation, password visibility, Caps Lock, button, loading, and success styling.
- Validate email format and require a password. Submission is simulated locally; never imply credentials are verified by a backend.
- Allow keyboard users to switch between login and sign-up.

## Accessibility and interaction
- Responsive at 320px and wider, with a layout suited to mobile and desktop.
- All controls are keyboard operable and have visible focus and hover states.
- Associate labels, hints, and errors with controls; expose invalid state; announce validation count, Caps Lock, loading, and success updates.
- Respect reduced motion.
- Update the Operator ID readout as values and validity change.
- Style autofill, text selection, and scrollbar for the dark theme.
- Include visible page language, skip link, semantic landmarks, and sufficient contrast.

## Out of scope
Real account creation, authentication, password storage, network transmission, and production legal documents. Terms and Privacy links are clearly prototype information, not legal advice or final policies.
