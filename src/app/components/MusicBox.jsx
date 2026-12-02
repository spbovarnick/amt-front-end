import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Howl, Howler } from "howler";
import { isSelectedTrack, stepAfterNewLinks } from "@/utils/audioRefresh.mjs";
import Track from "./Track";
import Player from "./Player";

const formatDuration = (seconds) => {
  if (!seconds && seconds !== 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const MusicBox = ({trackList, onMediaLoadFailed}) => {
  const [howls, setHowls] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState();
  const [trackTitle, setTrackTitle] = useState("");
  const [trackArtist, setTrackArtist] = useState("");
  const [trackAlbum, setTrackAlbum] = useState("");

  const howlsRef = useRef({});
  const retriesRef = useRef({});
  const retryTimeoutsRef = useRef({});
  const selectedIndexRef = useRef(0);
  const playAfterRefreshRef = useRef(false);
  const mountedRef = useRef(false);

  const selectTrack = (music, title, album, artist) => {
    if (!music) return;

    selectedMusic?.playing() && selectedMusic.pause();
    if (selectedMusic !== music) music.seek(0);
    music.play();
    selectedIndexRef.current = trackList.findIndex((track) => howlsRef.current[track.url] === music);
    setSelectedMusic(music);
    setIsPlaying(true);
    setTrackTitle(title);
    setTrackAlbum(album);
    setTrackArtist(artist);
  };

  // Howls are created once; an effect event always runs with the latest state.
  const onTrackEnd = useEffectEvent((endedUrl) => {
    const endedIndex = trackList.findIndex((track) => track.url === endedUrl);
    const nextTrack = endedIndex >= 0 ? trackList[endedIndex + 1] : undefined;
    const nextHowl = nextTrack && howlsRef.current[nextTrack.url];

    if (!nextHowl) {
      setIsPlaying(false);
      return;
    }

    const title = nextTrack.title ? nextTrack.title : nextTrack.filename;
    selectTrack(nextHowl, title, nextTrack.album, nextTrack.artist);
  });

  // The links expire, so a failed load usually means the item needs fresh ones. A new
  // trackList then arrives and reselectAfterNewLinks plays the same track again.
  const refreshAfterLoadError = useEffectEvent(async (url) => {
    if (!onMediaLoadFailed || !isSelectedTrack(trackList, url, selectedIndexRef.current)) return false;

    playAfterRefreshRef.current = true;
    const refreshed = await onMediaLoadFailed();
    if (!refreshed) playAfterRefreshRef.current = false;
    return refreshed;
  });

  const reselectAfterNewLinks = useEffectEvent(() => {
    const track = trackList[selectedIndexRef.current];
    const howl = track && howlsRef.current[track.url];
    const step = stepAfterNewLinks({
      hasTrack: Boolean(howl),
      linkChanged: howl !== selectedMusic,
      playAfterRefresh: playAfterRefreshRef.current,
    });
    playAfterRefreshRef.current = false;

    if (step === "replay") {
      selectTrack(howl, track.title ? track.title : track.filename, track.album, track.artist);
    } else if (step === "select") {
      setSelectedMusic(howl);
    }
    return step === "retry" ? track.url : null;
  });

  useEffect(() => {
    const isInitialLoad = Object.keys(howlsRef.current).length === 0;
    const currentUrls = new Set(trackList.map((track) => track.url));
    const maxRetries = 3;

    Object.keys(howlsRef.current).forEach((url) => {
      if (currentUrls.has(url)) return;

      howlsRef.current[url].unload();
      delete howlsRef.current[url];
      delete retriesRef.current[url];
      clearTimeout(retryTimeoutsRef.current[url]);
    });

    const createHowl = (url) => {
      const howl = new Howl({
        src: [url],
        html5: true,
        preload: false,
        onend: () => onTrackEnd(url),
        onloaderror: async (_id, error) => {
          if (await refreshAfterLoadError(url)) return;

          retryLoad(url, error);
        },
      });

      return howl;
    };

    const retryLoad = (url, error) => {
      // The refresh is awaited, so the visitor may have left the page by now.
      if (!mountedRef.current) return;

      const attempt = (retriesRef.current[url] || 0) + 1;
      retriesRef.current[url] = attempt;

      if (attempt <= maxRetries) {
        console.warn(`Retrying audio load (${attempt}/${maxRetries}) for ${url}:`, error);
        retryTimeoutsRef.current[url] = setTimeout(() => {
          howlsRef.current[url] = createHowl(url);
          setHowls({ ...howlsRef.current });
        }, 500 * attempt);
      } else {
        console.error(`Failed to load audio for ${url} after ${maxRetries} retries:`, error);
      }
    };

    trackList.forEach(({ url }) => {
      if (howlsRef.current[url]) return;

      howlsRef.current[url] = createHowl(url);
    });

    setHowls({ ...howlsRef.current });

    if (isInitialLoad && trackList[0]) {
      setSelectedMusic(howlsRef.current[trackList[0].url]);
      setTrackTitle(trackList[0].title ? trackList[0].title : trackList[0].filename);
      setTrackAlbum(trackList[0].album);
      setTrackArtist(trackList[0].artist);
    } else if (!isInitialLoad) {
      const unchangedUrl = reselectAfterNewLinks();
      if (unchangedUrl) retryLoad(unchangedUrl, "the refresh returned the same link");
    }
  }, [trackList]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      Object.values(retryTimeoutsRef.current).forEach(id => {
        clearTimeout(id)
      })
      Howler.unload();
    };
  }, [])

  const currentIndex = trackList.findIndex((track) => howls[track.url] === selectedMusic);
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < trackList.length - 1;

  const onPrevious = () => {
    const track = trackList[currentIndex - 1];
    const title = track.title ? track.title : track.filename
    selectTrack(howls[track.url], title , track.album, track.artist);
  };

  const onNext = () => {
    const track = trackList[currentIndex + 1];
    const title = track.title ? track.title : track.filename
    selectTrack(howls[track.url], title, track.album, track.artist);
  };

  return (
    <div className="music-box">
      <div className="album-info">
        <div className="artist-name-hl">{selectedMusic && trackArtist}</div>
        <div className="album-title-hl">{selectedMusic && trackAlbum}</div>
      </div>
      <Player
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        selectedMusic={selectedMusic}
        trackTitle={trackTitle}
        onPrevious={onPrevious}
        onNext={onNext}
        hasPrevious={hasPrevious}
        hasNext={hasNext}
      />
      <table className="track-table">
        <tbody>
        {trackList.map((track, i) =>(
          <tr className="track-row" key={`${track.title || track.filename}-${i}`}>
            <Track
              trackTitle={track.title ? track.title : track.filename}
              music={howls[track.url]}
              album={track.album ? track.album : ""}
              track={track}
              artist={track.artist ? track.artist : ""}
              duration={formatDuration(track.duration)}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              selectedMusic={selectedMusic}
              selectTrack={selectTrack}
              trackNumber={i+1}
            />
          </tr>
        ))}
        </tbody>
      </table>
    </div>
  );
}

export default MusicBox;