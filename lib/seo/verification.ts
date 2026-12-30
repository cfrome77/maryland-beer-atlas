/** Search Console's HTML-tag method; DNS verification needs no code. */
export function googleSiteVerification(): { google: string } | undefined {
  const token = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  return token ? { google: token } : undefined;
}
