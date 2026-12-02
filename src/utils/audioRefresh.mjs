export function isSelectedTrack(trackList, url, selectedIndex) {
  const index = trackList.findIndex((track) => track.url === url);
  return index >= 0 && index === selectedIndex;
}

// "retry": the refetch brought back the same link (links only expire in production),
// so fall back to the normal load retries instead of waiting for a swap that never comes.
export function stepAfterNewLinks({ hasTrack, linkChanged, playAfterRefresh }) {
  if (!hasTrack) return "none";
  if (!linkChanged) return playAfterRefresh ? "retry" : "none";
  return playAfterRefresh ? "replay" : "select";
}
