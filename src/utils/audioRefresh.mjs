export function isSelectedTrack(trackList, url, selectedIndex) {
  const index = trackList.findIndex((track) => track.url === url);
  return index >= 0 && index === selectedIndex;
}

export function stepAfterNewLinks({ hasTrack, linkChanged, playAfterRefresh }) {
  if (!hasTrack || !linkChanged) return "none";
  return playAfterRefresh ? "replay" : "select";
}
