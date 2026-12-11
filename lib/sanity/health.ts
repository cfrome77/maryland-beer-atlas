let lastSuccessfulFetchAt: string | null = null;

export function recordSuccessfulFetch(timestamp: Date = new Date()): void {
  lastSuccessfulFetchAt = timestamp.toISOString();
}

export function getLastSuccessfulFetchAt(): string | null {
  return lastSuccessfulFetchAt;
}

export function resetSanityHealthState(): void {
  lastSuccessfulFetchAt = null;
}
