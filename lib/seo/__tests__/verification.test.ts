import { afterEach, describe, expect, it } from 'vitest';
import { googleSiteVerification } from '../verification';

describe('googleSiteVerification', () => {
  const original = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
    } else {
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = original;
    }
  });

  it('renders nothing when the token is unset', () => {
    delete process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
    expect(googleSiteVerification()).toBeUndefined();
  });

  it('renders the token when it is set', () => {
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = 'abc123';
    expect(googleSiteVerification()).toEqual({ google: 'abc123' });
  });

  it('ignores whitespace-only values', () => {
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = '   ';
    expect(googleSiteVerification()).toBeUndefined();
  });
});
