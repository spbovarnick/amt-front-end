// Media links from the admin are signed and expire, and the player can't see
// the 403/404 status, so any load failure triggers one refresh. The cooldown
// stops a file that's genuinely missing from refetching the item in a loop.
export function createRefreshGate(refresh, {
  cooldownMs = 60_000,
  now = () => Date.now(),
  onError = (error) => console.error("Could not refresh media links:", error),
} = {}) {
  let inFlight = null;
  let lastStartedAt = -Infinity;

  return function requestRefresh() {
    if (inFlight) return inFlight;
    if (now() - lastStartedAt < cooldownMs) return Promise.resolve(false);

    lastStartedAt = now();
    inFlight = Promise.resolve()
      .then(refresh)
      .then(
        () => true,
        (error) => { onError(error); return false; },
      )
      .finally(() => { inFlight = null; });
    return inFlight;
  };
}
