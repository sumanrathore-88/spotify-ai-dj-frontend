
import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";

import api from "../../services/api";

import {
  searchMusic,
  searchMusicByKeywords,
} from "../../services/musicService";

import {
  getMoodRecommendations,
  getPersonalizedRecommendations,
} from "../../services/recommendationService";

import MusicPlayer from "../../components/MusicPlayer";
import MoodSelector from "../../components/MoodSelector";

import socket from "../../services/socket";

function Lounge() {
  const { loungeId } = useParams();
  const navigate = useNavigate();

  const [lounge, setLounge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [songs, setSongs] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [addingSongId, setAddingSongId] = useState(null);
  const [addingAllToQueue, setAddingAllToQueue] = useState(false);
  const [removingQueueId, setRemovingQueueId] = useState(null);

  const [queue, setQueue] = useState([]);
  // Start in loading state so the first render can show the queue loader.
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState("");

  const [currentSong, setCurrentSong] = useState(null);
  const [playbackCommand, setPlaybackCommand] = useState(null);



  // MOOD RECOMMENDATION STATES
  const [selectedMood, setSelectedMood] = useState("");
  const [recommendationKeywords, setRecommendationKeywords] = useState([]);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState("");

  // PERSONALIZED RECOMMENDATION STATES
  const [personalizedSongs, setPersonalizedSongs] = useState([]);
  const [personalizedLoading, setPersonalizedLoading] = useState(false);
  const [personalizedError, setPersonalizedError] = useState("");

  // FETCH LOUNGE DETAILS
  useEffect(() => {
    const fetchLounge = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/lounges/${loungeId}`);
        setLounge(response.data.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load lounge details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLounge();
  }, [loungeId]);

  // FETCH QUEUE
  const fetchQueue = useCallback(async () => {
    try {
      const response = await api.get(`/queue/${loungeId}`);
      setQueue(response.data.data || []);
      setQueueError("");
    } catch (err) {
      setQueueError(
        err.response?.data?.message ||
        "Unable to load music queue."
      );
    } finally {
      setQueueLoading(false);
    }
  }, [loungeId]);

  // INITIAL QUEUE LOAD
  useEffect(() => {
    let cancelled = false;

    const loadInitialQueue = async () => {
      try {
        const response = await api.get(`/queue/${loungeId}`);

        if (!cancelled) {
          setQueue(response.data.data || []);
          setQueueError("");
        }
      } catch (err) {
        if (!cancelled) {
          setQueueError(
            err.response?.data?.message ||
            "Unable to load music queue."
          );
        }
      } finally {
        if (!cancelled) {
          setQueueLoading(false);
        }
      }
    };

    loadInitialQueue();

    return () => {
      cancelled = true;
    };
  }, [loungeId]);

  // SOCKET CONNECTION AND REAL-TIME UPDATES
  useEffect(() => {
    if (!loungeId) return;

    const handleConnect = () => {
      console.log("Socket connected:", socket.id);
      socket.emit("join-lounge", loungeId);
    };

    const handleQueueUpdate = (data) => {
      if (String(data.loungeId) === String(loungeId)) {
        console.log("Queue updated:", data.action);
        fetchQueue();
      }
    };

    const handlePlaybackSync = (data) => {
      if (String(data.loungeId) !== String(loungeId)) return;

      console.log("Playback event received:", data.action);

      if (data.action === "select" && data.song) {
        setCurrentSong(data.song);
      }

      setPlaybackCommand({
        ...data,
        receivedAt: Date.now(),
      });
    };

    socket.on("connect", handleConnect);
    socket.on("queue-updated", handleQueueUpdate);
    socket.on("playback-sync", handlePlaybackSync);

    if (!socket.connected) {
      socket.connect();
    } else {
      socket.emit("join-lounge", loungeId);
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("queue-updated", handleQueueUpdate);
      socket.off("playback-sync", handlePlaybackSync);

      if (socket.connected) {
        socket.emit("leave-lounge", loungeId);
        socket.disconnect();
      }
    };
  }, [loungeId, fetchQueue]);

  // MOOD-BASED MULTIPLE KEYWORD RECOMMENDATIONS
  const handleMoodSelect = async (mood) => {
    try {
      setSelectedMood(mood);
      setRecommendationLoading(true);
      setRecommendationError("");

      setRecommendationKeywords([]);
      setSearchError("");
      setSongs([]);

      const response = await getMoodRecommendations(mood);

      const keywords = response.keywords || [];

      setRecommendationKeywords(keywords);

      if (keywords.length === 0) {
        setRecommendationError("No recommendations found.");
        return;
      }

      setSearchLoading(true);

      // Search all keywords and rank the songs
      const results = await searchMusicByKeywords(keywords);

      setSongs(results || []);

      if (!results || results.length === 0) {
        setSearchError("No songs found for this mood.");
      }
    } catch (err) {
      console.error("Mood Recommendation Error:", err);

      setRecommendationError(
        err.response?.data?.message ||
        err.message ||
        "Unable to get mood recommendations."
      );
    } finally {
      setRecommendationLoading(false);
      setSearchLoading(false);
    }
  };


  // FETCH PERSONALIZED RECOMMENDATIONS
  const fetchPersonalizedRecommendations = async () => {
    try {
      setPersonalizedLoading(true);
      setPersonalizedError("");

      const results = await getPersonalizedRecommendations();

      setPersonalizedSongs(results || []);

      if (!results || results.length === 0) {
        setPersonalizedError(
          "No personalized recommendations available yet. Play more songs to improve your recommendations."
        );
      }
    } catch (err) {
      console.error("Personalized Recommendations Error:", err);

      setPersonalizedError(
        err.message || "Unable to load personalized recommendations."
      );
    } finally {
      setPersonalizedLoading(false);
    }
  };


  // SEARCH MUSIC
  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchTerm.trim()) return;

    try {
      setSearchLoading(true);
      setSearchError("");
      setSongs([]);

      const results = await searchMusic(searchTerm.trim());

      setSongs(results || []);

      if (!results || results.length === 0) {
        setSearchError("No songs found. Try another search.");
      }
    } catch (err) {
      console.error("Music Search Error:", err);

      setSearchError("Unable to search songs. Please try again.");
    } finally {
      setSearchLoading(false);
    }
  };

  // SEARCH INDIVIDUAL MOOD KEYWORD
  const handleKeywordSearch = async (keyword) => {
    try {
      setSearchTerm(keyword);
      setSearchLoading(true);
      setSearchError("");
      setSongs([]);

      const results = await searchMusic(keyword);

      setSongs(results || []);

      if (!results || results.length === 0) {
        setSearchError(`No songs found for "${keyword}".`);
      }
    } catch (err) {
      console.error("Keyword Search Error:", err);
      setSearchError("Unable to search this keyword.");
    } finally {
      setSearchLoading(false);
    }
  };

  // ADD ONE SONG TO QUEUE
  const handleAddToQueue = async (song) => {
    try {
      setAddingSongId(song.trackId);

      const response = await api.post(`/queue/${loungeId}`, {
        trackId: String(song.trackId),
        trackName: song.trackName,
        artistName: song.artistName,
        albumName: song.collectionName || "",
        artworkUrl: song.artworkUrl100 || "",
        previewUrl: song.previewUrl || "",
      });

      alert(response.data.message || "Song added to queue!");

      await fetchQueue();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to add song to queue."
      );
    } finally {
      setAddingSongId(null);
    }
  };

  // ADD ALL SONGS TO QUEUE
  const handleAddAllToQueue = async () => {
    if (songs.length === 0) {
      alert("No recommended songs available.");
      return;
    }

    const confirmAdd = window.confirm(
      `Add all ${songs.length} songs to this lounge queue?`
    );

    if (!confirmAdd) return;

    try {
      setAddingAllToQueue(true);

      let addedCount = 0;
      let failedCount = 0;

      for (const song of songs) {
        try {
          await api.post(`/queue/${loungeId}`, {
            trackId: String(song.trackId),
            trackName: song.trackName,
            artistName: song.artistName,
            albumName: song.collectionName || "",
            artworkUrl: song.artworkUrl100 || "",
            previewUrl: song.previewUrl || "",
          });

          addedCount++;
        } catch (err) {
          failedCount++;

          console.error(
            `Failed to add ${song.trackName}:`,
            err.response?.data || err.message
          );
        }
      }

      await fetchQueue();

      alert(
        `Queue update complete!\n\nAdded: ${addedCount}\nFailed: ${failedCount}`
      );
    } catch (err) {
      console.error("Add All Error:", err);
      alert("Unable to add songs to queue.");
    } finally {
      setAddingAllToQueue(false);
    }
  };

  // REMOVE SONG FROM QUEUE
  const handleRemoveFromQueue = async (queueId) => {
    const confirmRemove = window.confirm(
      "Are you sure you want to remove this song from the queue?"
    );

    if (!confirmRemove) return;

    try {
      setRemovingQueueId(queueId);

      const response = await api.delete(
        `/queue/${loungeId}/${queueId}`
      );

      alert(response.data.message || "Song removed from queue.");

      await fetchQueue();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to remove song from queue."
      );
    } finally {
      setRemovingQueueId(null);
    }
  };




  // Prevent duplicate next-song requests from the same browser
  const transitionInProgress = useRef(false);

  // AUTOMATICALLY COMPLETE CURRENT SONG AND PLAY NEXT QUEUED SONG
  const handleSongEnded = async () => {
    if (!currentSong?.trackId || transitionInProgress.current) return;

    transitionInProgress.current = true;

    try {
      const response = await api.post(`/queue/${loungeId}/next`, {
        trackId: String(currentSong.trackId),
      });

      await fetchQueue();

      const nextSong = response.data?.data;

      if (!nextSong) {
        return;
      }

      // Backend broadcasts select + play to every lounge member.
      // Set local song as a fallback; playback is driven by Socket.IO.
      setCurrentSong({
        trackId: String(nextSong.trackId),
        trackName: nextSong.trackName,
        artistName: nextSong.artistName,
        collectionName: nextSong.albumName || "",
        artworkUrl100: nextSong.artworkUrl || "",
        previewUrl: nextSong.previewUrl || "",
      });
    } catch (error) {
      // Another lounge member may have completed the same song first.
      if (error.response?.status !== 409) {
        console.error(
          "Auto Queue Error:",
          error.response?.data || error.message
        );
      }

      await fetchQueue();
    } finally {
      transitionInProgress.current = false;
    }
  };

  // SELECT SONG
  const selectSong = (song) => {
    const selectedSong = {
      trackId: String(song.trackId),
      trackName: song.trackName,
      artistName: song.artistName,
      collectionName:
        song.collectionName || song.albumName || "",
      artworkUrl100:
        song.artworkUrl100 || song.artworkUrl || "",
      previewUrl: song.previewUrl || "",
    };

    transitionInProgress.current = false;
    setCurrentSong(selectedSong);

    socket.emit("playback-control", {
      loungeId,
      action: "select",
      song: selectedSong,
    });
  };

  // LOADING
  if (loading) {
    return (
      <div className="container py-5 text-white text-center">
        Loading Lounge...
      </div>
    );
  }

  // ERROR
  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>

        <button
          className="btn btn-success"
          onClick={() => navigate("/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="container py-5 text-white">
      <h1>Live DJ Lounge</h1>
      <p className="text-secondary">{lounge?.name}</p>

      {/* LOUNGE DETAILS */}
      <div className="card bg-dark text-white p-4 mt-4">
        <h4>Lounge Details</h4>

        <p>
          Description: {lounge?.description || "No description"}
        </p>

        <p>Owner: {lounge?.owner?.name}</p>

        <p>
          Members: {lounge?.members?.length || 0} /{" "}
          {lounge?.maxMembers}
        </p>

        <p>
          Privacy: {lounge?.isPrivate ? "Private" : "Public"}
        </p>

        <p className="mb-0">
          Invite Code: {lounge?.inviteCode}
        </p>
      </div>

      {/* MOOD SELECTOR */}
      <div className="mt-3">
        <MoodSelector
          selectedMood={selectedMood}
          onMoodSelect={handleMoodSelect}
          loading={recommendationLoading}
        />

        {recommendationError && (
          <div className="alert alert-danger mt-3">
            {recommendationError}
          </div>
        )}

        {/* RECOMMENDED KEYWORDS */}
        {recommendationKeywords.length > 0 && (
          <div className="card bg-dark text-white p-4 mt-3">
            <h5>🎧 Recommended Music Keywords</h5>

            <p className="text-secondary">
              Selected Mood: {selectedMood}
            </p>

            <div className="d-flex flex-wrap gap-2">
              {recommendationKeywords.map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  className="btn btn-outline-success btn-sm"
                  onClick={() => handleKeywordSearch(keyword)}
                  disabled={searchLoading || addingAllToQueue}
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>


      {/* PERSONALIZED RECOMMENDATIONS */}
      <div className="card bg-dark text-white p-4 mt-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h4>✨ Personalized For You</h4>
            <p className="text-secondary mb-0">
              Music recommendations based on your listening history.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-success"
            onClick={fetchPersonalizedRecommendations}
            disabled={personalizedLoading}
          >
            {personalizedLoading
              ? "Loading..."
              : personalizedSongs.length > 0
                ? "Refresh Recommendations"
                : "Get Recommendations"}
          </button>
        </div>

        {personalizedLoading && (
          <p className="text-info mt-3">
            Finding music based on your preferences...
          </p>
        )}

        {personalizedError && !personalizedLoading && (
          <div className="alert alert-info mt-3 mb-0">
            {personalizedError}
          </div>
        )}

        {!personalizedLoading && personalizedSongs.length > 0 && (
          <div className="row g-3 mt-2">
            {personalizedSongs.map((song) => (
              <div className="col-md-6 col-lg-4" key={song.trackId}>
                <div className="card bg-secondary text-white h-100 p-3">
                  <img
                    src={
                      song.artworkUrl100 ||
                      "https://placehold.co/300x300?text=Music"
                    }
                    alt={song.trackName}
                    className="rounded mb-3"
                    style={{
                      width: "100%",
                      height: "180px",
                      objectFit: "cover",
                    }}
                  />

                  <h6>{song.trackName}</h6>

                  <p className="text-light small mb-2">
                    {song.artistName}
                  </p>

                  {song.recommendationScore !== undefined && (
                    <small className="text-warning mb-3">
                      Match score: {song.recommendationScore}
                    </small>
                  )}

                  <div className="d-flex gap-2 flex-wrap mt-auto">
                    <button
                      type="button"
                      className="btn btn-outline-light btn-sm"
                      onClick={() => selectSong(song)}
                      disabled={!song.previewUrl}
                    >
                      Play Preview
                    </button>

                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => handleAddToQueue(song)}
                      disabled={addingSongId === song.trackId}
                    >
                      {addingSongId === song.trackId
                        ? "Adding..."
                        : "+ Add to Queue"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>





      {/* MUSIC SEARCH */}
      <div className="card bg-dark text-white p-4 mt-3">
        <h4>Search Music</h4>

        <form onSubmit={handleSearch}>
          <div className="input-group mt-3">
            <input
              type="search"
              className="form-control"
              placeholder="Search song or artist..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <button
              type="submit"
              className="btn btn-success"
              disabled={searchLoading || addingAllToQueue}
            >
              {searchLoading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {searchLoading && (
          <p className="text-info mt-3 mb-0">
            Searching songs...
          </p>
        )}

        {searchError && (
          <div className="alert alert-danger mt-3">
            {searchError}
          </div>
        )}

        {/* SEARCH RESULTS */}
        {songs.length > 0 && (
          <div className="mt-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                <h5>Search Results</h5>

                <span className="badge bg-success">
                  {songs.length} Songs Found
                </span>
              </div>

              <button
                type="button"
                className="btn btn-success"
                onClick={handleAddAllToQueue}
                disabled={
                  addingAllToQueue ||
                  addingSongId !== null ||
                  searchLoading
                }
              >
                {addingAllToQueue
                  ? "Adding Songs..."
                  : "+ Add All to Queue"}
              </button>
            </div>

            {addingAllToQueue && (
              <div className="alert alert-info mt-3">
                Adding songs to queue. Please wait...
              </div>
            )}

            {songs.map((song) => (
              <div
                key={song.trackId}
                className="d-flex align-items-center gap-3 border-bottom border-secondary py-3 flex-wrap"
              >
                <img
                  src={song.artworkUrl100}
                  alt={song.trackName}
                  width="60"
                  height="60"
                  style={{ objectFit: "cover" }}
                />

                <div className="flex-grow-1">
                  <h6 className="mb-1">{song.trackName}</h6>

                  <small className="text-secondary">
                    {song.artistName}
                  </small>

                  {song.recommendationScore !== undefined && (
                    <div>
                      <small className="text-success">
                        Recommendation score:{" "}
                        {song.recommendationScore}
                      </small>
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2 flex-wrap">
                  <button
                    type="button"
                    className="btn btn-outline-light btn-sm"
                    onClick={() => selectSong(song)}
                    disabled={
                      !song.previewUrl ||
                      addingAllToQueue
                    }
                  >
                    Play Preview
                  </button>

                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => handleAddToQueue(song)}
                    disabled={
                      addingSongId === song.trackId ||
                      addingAllToQueue
                    }
                  >
                    {addingSongId === song.trackId
                      ? "Adding..."
                      : "+ Add to Queue"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!searchLoading &&
          searchTerm &&
          songs.length === 0 &&
          !searchError && (
            <p className="text-secondary mt-3">
              No songs found. Search another song.
            </p>
          )}
      </div>

      {/* MUSIC PLAYER */}
      {currentSong ? (

        <MusicPlayer
          key={currentSong?.trackId}
          song={currentSong}
          loungeId={loungeId}
          playbackCommand={playbackCommand}
          onSongEnded={handleSongEnded}
          onPlaybackAction={(action, details = {}) => {
            socket.emit("playback-control", {
              loungeId,
              action,
              ...details,
            });
          }}
        />

      ) : (
        <div className="card bg-dark text-white p-4 mt-3">
          <h4>Now Playing</h4>

          <p className="text-secondary mb-0">
            Select a song and click Play Preview.
          </p>
        </div>
      )}

      {/* NEXT UP */}
      <div className="card bg-dark text-white p-4 mt-3">
        <div className="d-flex justify-content-between align-items-center">
          <h4>Next Up</h4>

          <button
            type="button"
            className="btn btn-outline-success btn-sm"
            onClick={() => {
              setQueueLoading(true);
              fetchQueue();
            }}
            disabled={queueLoading}
          >
            {queueLoading ? "Refreshing..." : "Refresh Queue"}
          </button>
        </div>

        {queueLoading && (
          <p className="text-secondary mt-3">
            Loading music queue...
          </p>
        )}

        {queueError && (
          <div className="alert alert-danger mt-3">
            {queueError}
          </div>
        )}

        {!queueLoading &&
          !queueError &&
          queue.length === 0 && (
            <p className="text-secondary mt-3">
              No songs in queue. Add your favourite music!
            </p>
          )}

        {!queueLoading &&
          queue.map((song) => {
            const isSelected =
              currentSong?.trackId === String(song.trackId);

            return (
              <div
                key={song._id}
                className="d-flex align-items-center gap-3 border-bottom border-secondary py-3 flex-wrap"
              >
                {song.artworkUrl && (
                  <img
                    src={song.artworkUrl}
                    alt={song.trackName}
                    width="55"
                    height="55"
                    style={{ objectFit: "cover" }}
                  />
                )}

                <div className="flex-grow-1">
                  <h6 className="mb-1">{song.trackName}</h6>

                  <small className="text-secondary">
                    {song.artistName}
                  </small>

                  <div>
                    <small className="text-secondary">
                      Added by: {song.addedBy?.name || "Unknown"}
                    </small>
                  </div>
                </div>

                <div className="d-flex gap-2 align-items-center flex-wrap">
                  <button
                    type="button"
                    className={`btn btn-sm ${isSelected
                      ? "btn-outline-info"
                      : "btn-success"
                      }`}
                    onClick={() => selectSong(song)}
                    disabled={!song.previewUrl}
                  >
                    {isSelected ? "Selected" : "Queued"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm"
                    onClick={() => selectSong(song)}
                    disabled={!song.previewUrl}
                  >
                    Play Preview
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleRemoveFromQueue(song._id)}
                    disabled={removingQueueId === song._id}
                  >
                    {removingQueueId === song._id
                      ? "Removing..."
                      : "Remove"}
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* LOUNGE MEMBERS */}
      <div className="card bg-dark text-white p-4 mt-3">
        <h4>Lounge Members</h4>

        {lounge?.members?.map((member) => (
          <div key={member._id} className="mb-2">
            {member.name}

            <span className="text-secondary ms-2">
              ({member.email})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Lounge;
