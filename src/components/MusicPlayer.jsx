import { useRef, useState, useEffect, useCallback } from "react";
import api from "../services/api";

function MusicPlayer({
  song,
  loungeId,
  onPlaybackAction,
  playbackCommand,
  autoPlay = false,
  onSongEnded,
}) {
  const audioRef = useRef(null);
  const pendingRemotePlay = useRef(null);
  const lastSavedTrack = useRef(null);
  const autoPlayHandled = useRef(null);
  const transitionStarted = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playerError, setPlayerError] = useState("");
  const [historyMessage, setHistoryMessage] = useState("");

  // SAVE LISTENING HISTORY
  const saveListeningHistory = useCallback(async () => {
    if (!song?.trackId || !loungeId) return;

    const trackKey = `${loungeId}-${song.trackId}`;
    if (lastSavedTrack.current === trackKey) return;

    lastSavedTrack.current = trackKey;

    try {
      await api.post("/listening-history", {
        loungeId,
        trackId: String(song.trackId),
        trackName: song.trackName,
        artistName: song.artistName,
        albumName: song.collectionName || song.albumName || "",
        artworkUrl: song.artworkUrl100 || song.artworkUrl || "",
        previewUrl: song.previewUrl || "",
      });

      setHistoryMessage("Listening history saved.");
    } catch (error) {
      lastSavedTrack.current = null;
      console.error(
        "Listening History Error:",
        error.response?.data || error.message
      );
      setHistoryMessage("Unable to save listening history.");
    }
  }, [song, loungeId]);

  // RESET AUDIO AND NON-RENDERING PLAYER REFERENCES WHEN SONG CHANGES.
  // The parent should key this component by song.trackId so React resets
  // its UI state naturally when a different song is selected.
  useEffect(() => {
    const audio = audioRef.current;

    pendingRemotePlay.current = null;
    lastSavedTrack.current = null;
    autoPlayHandled.current = null;
    transitionStarted.current = false;

    if (audio) {
      audio.pause();
      audio.load();
    }

    return () => {
      if (audio) audio.pause();
    };
  }, [song?.previewUrl]);

  // RECEIVE REMOTE PLAYBACK COMMANDS.
  // Playback state is updated by the audio element's onPlay/onPause,
  // and progress is updated by onTimeUpdate/onSeeked.
  useEffect(() => {
    if (!playbackCommand || !audioRef.current) return;

    const audio = audioRef.current;
    const { action, currentTime: remoteTime } = playbackCommand;
    if (action === "select") return;

    const time = Math.max(0, Number(remoteTime) || 0);

    if (action === "play") {
      pendingRemotePlay.current = time;

      if (audio.readyState >= 2) {
        audio.currentTime = time;

        audio.play()
          .then(() => {
            pendingRemotePlay.current = null;
            saveListeningHistory();
          })
          .catch((error) => {
            console.error("Remote playback failed:", error);
            setPlayerError(
              "Remote playback was blocked. Press Play to start."
            );
          });
      }
    } else if (action === "pause") {
      pendingRemotePlay.current = null;
      audio.pause();
      audio.currentTime = time;
    } else if (action === "seek") {
      audio.currentTime = time;
    }
  }, [playbackCommand, saveListeningHistory]);

  // LOCAL PLAY
  const handlePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      setPlayerError("");
      await audio.play();

      onPlaybackAction?.("play", {
        currentTime: audio.currentTime,
      });

      await saveListeningHistory();
    } catch (error) {
      console.error("Audio playback failed:", error);
      setPlayerError("Unable to play this song preview.");
    }
  };

  // LOCAL PAUSE
  const handlePause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();

    onPlaybackAction?.("pause", {
      currentTime: audio.currentTime,
    });
  };

  // LOCAL SEEK
  const handleSeek = (event) => {
    const time = Number(event.target.value);
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = time;

    onPlaybackAction?.("seek", {
      currentTime: time,
    });
  };

  // COMPLETE CURRENT SONG ONCE (NATURAL END OR MANUAL SKIP)
  const handleEnded = () => {
    if (transitionStarted.current) return;

    transitionStarted.current = true;
    const audio = audioRef.current;

    if (audio && !audio.ended) {
      audio.pause();
    }

    setPlayerError("");

    if (typeof onSongEnded === "function") {
      onSongEnded();
    } else {
      setPlayerError("Next-song handler is not configured.");
      transitionStarted.current = false;
    }
  };

  // HANDLE AUDIO READY
  const handleCanPlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    const pendingTime = pendingRemotePlay.current;

    if (pendingTime !== null) {
      pendingRemotePlay.current = null;
      audio.currentTime = pendingTime;

      try {
        await audio.play();
        setPlayerError("");
        await saveListeningHistory();
      } catch (error) {
        console.error("Remote playback failed:", error);
        setPlayerError(
          "Remote playback was blocked. Press Play to start."
        );
      }
      return;
    }

    // Optional local auto-play support.
    const trackKey = String(song?.trackId || "");

    if (
      autoPlay &&
      trackKey &&
      autoPlayHandled.current !== trackKey
    ) {
      autoPlayHandled.current = trackKey;

      try {
        audio.currentTime = 0;
        await audio.play();
        setPlayerError("");

        onPlaybackAction?.("play", { currentTime: 0 });
        await saveListeningHistory();
      } catch (error) {
        console.error("Automatic playback failed:", error);
        setPlayerError(
          "Automatic playback was blocked. Press Play to continue."
        );
      }
    }
  };

  // FORMAT TIME
  const formatTime = (time) => {
    if (!Number.isFinite(time)) return "0:00";

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };

  // NO PLAYABLE SONG
  if (!song?.previewUrl) {
    return (
      <div className="card bg-dark text-white p-4 mt-3">
        <h4>Music Player</h4>
        <p className="text-secondary mb-0">
          No playable preview available for this song.
        </p>
      </div>
    );
  }

  return (
    <div className="card bg-dark text-white p-4 mt-3">
      <h4>Music Player</h4>

      <audio
        ref={audioRef}
        src={song.previewUrl}
        onCanPlay={handleCanPlay}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onSeeked={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
            setCurrentTime(audioRef.current.currentTime || 0);
          }
        }}
        onEnded={handleEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* SONG DETAILS */}
      <div className="d-flex align-items-center gap-3 mt-3">
        <img
          src={song.artworkUrl100 || song.artworkUrl}
          alt={song.trackName}
          width="75"
          height="75"
          style={{
            objectFit: "cover",
            borderRadius: "8px",
          }}
        />

        <div className="flex-grow-1">
          <h5 className="mb-1">{song.trackName}</h5>
          <p className="text-secondary mb-0">{song.artistName}</p>
        </div>
      </div>

      {/* PLAYER ERROR */}
      {playerError && (
        <div className="alert alert-warning mt-3 mb-0">
          {playerError}
        </div>
      )}

      {/* HISTORY STATUS */}
      {historyMessage && (
        <small className="text-success mt-2">
          {historyMessage}
        </small>
      )}

      {/* PROGRESS BAR */}
      <div className="mt-4">
        <input
          type="range"
          className="form-range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          onChange={handleSeek}
          disabled={!duration}
        />

        <div className="d-flex justify-content-between text-secondary">
          <small>{formatTime(currentTime)}</small>
          <small>{formatTime(duration)}</small>
        </div>
      </div>

      {/* PLAY / PAUSE / SKIP */}
      <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
        {isPlaying ? (
          <button
            type="button"
            className="btn btn-outline-light"
            onClick={handlePause}
          >
            Pause
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-success"
            onClick={handlePlay}
          >
            Play
          </button>
        )}

        <button
          type="button"
          className="btn btn-outline-warning"
          onClick={handleEnded}
          disabled={!song?.previewUrl}
        >
          <i className="bi bi-skip-forward-fill me-1"></i>
          Skip
        </button>
      </div>
    </div>
  );
}

export default MusicPlayer;
