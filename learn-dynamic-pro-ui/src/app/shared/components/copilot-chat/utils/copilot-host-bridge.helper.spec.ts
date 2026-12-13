import { readHostElementAttributes } from './copilot-host-bridge.helper';

describe('copilot-host-bridge.helper - readHostElementAttributes', () => {
  it('extracts kebab-case sso-token attribute and strips angle brackets/whitespace', () => {
    const el = document.createElement('div');
    el.setAttribute('sso-token', '  <eyJhbGciOiJIUzI1NiJ9.payload.sig>  ');
    el.setAttribute('erp-key', 'Purchases');

    const snap = readHostElementAttributes(el, {});

    expect(snap.ssoToken).toBe('eyJhbGciOiJIUzI1NiJ9.payload.sig');
    expect(snap.erpKey).toBe('Purchases');
  });

  it('falls back to camelCase ssoToken attribute when sso-token is absent', () => {
    const el = document.createElement('div');
    el.setAttribute('ssoToken', 'camel-sso-jwt');

    const snap = readHostElementAttributes(el, {});

    expect(snap.ssoToken).toBe('camel-sso-jwt');
  });

  it('preserves already-bound current.ssoToken over host attribute', () => {
    const el = document.createElement('div');
    el.setAttribute('sso-token', 'attr-token');

    const snap = readHostElementAttributes(el, { ssoToken: ' <input-token> ' });

    expect(snap.ssoToken).toBe('input-token');
  });
});
