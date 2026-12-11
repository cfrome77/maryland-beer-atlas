import type { Brewery } from '../types';

/**
 * Brewery fields that are safe to expose through public APIs.
 *
 * `verification` holds editorial audit metadata (source URLs, notes, per-field
 * confidence) and `verificationSource`/`sourceInfo` identify where the record
 * was checked. None of that is needed by API consumers; the user-facing trust
 * signals are `verificationStatus` and `lastVerified`.
 */
export type PublicBrewery = Omit<Brewery, 'verification' | 'verificationSource' | 'sourceInfo'>;

export function toPublicBrewery(brewery: Brewery): PublicBrewery {
  const { verification, verificationSource, sourceInfo, ...publicFields } = brewery;
  void verification;
  void verificationSource;
  void sourceInfo;
  return publicFields;
}

export function toPublicBreweries(breweries: Brewery[]): PublicBrewery[] {
  return breweries.map(toPublicBrewery);
}
