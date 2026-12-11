export class SanityUnavailableError extends Error {
  constructor(repository: string, detail: string, options?: ErrorOptions) {
    super(`[${repository}] ${detail}. Refusing to serve mock data in production.`, options);
    this.name = 'SanityUnavailableError';
  }
}
