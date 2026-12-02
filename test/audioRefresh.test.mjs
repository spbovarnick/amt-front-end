import { test } from "node:test";
import assert from "node:assert/strict";
import { isSelectedTrack, stepAfterNewLinks } from "../src/utils/audioRefresh.mjs";

const trackList = [{ url: "a.mp3" }, { url: "b.mp3" }];

test("refreshes only for the track the visitor selected", () => {
  for (const [url, selectedIndex, expected] of [
    ["a.mp3", 0, true],
    ["b.mp3", 1, true],
    ["b.mp3", 0, false],
    ["gone.mp3", 0, false],
    ["a.mp3", -1, false],
  ]) assert.equal(isSelectedTrack(trackList, url, selectedIndex), expected, `${url} with ${selectedIndex} selected`);
});

test("treats an empty track list as nothing selected", () => {
  assert.equal(isSelectedTrack([], "a.mp3", 0), false);
});

test("decides what the player does once new links arrive", () => {
  for (const [state, expected] of [
    [{ hasTrack: true, linkChanged: true, playAfterRefresh: true }, "replay"],
    [{ hasTrack: true, linkChanged: true, playAfterRefresh: false }, "select"],
    [{ hasTrack: true, linkChanged: false, playAfterRefresh: false }, "none"],
    [{ hasTrack: true, linkChanged: false, playAfterRefresh: true }, "retry"],
    [{ hasTrack: false, linkChanged: true, playAfterRefresh: true }, "none"],
  ]) assert.equal(stepAfterNewLinks(state), expected, JSON.stringify(state));
});
