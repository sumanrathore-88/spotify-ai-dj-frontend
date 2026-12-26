
import { useEffect, useState } from "react";
import api from "../../services/api";

function ListeningHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // INITIAL HISTORY LOAD
  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      try {
        const response = await api.get("/listening-history");

        if (!cancelled) {
          setHistory(response.data.data || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Listening history error:", err);

          setError(
            err.response?.data?.message ||
              "Unable to load listening history."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  // MANUAL REFRESH
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/listening-history");

      setHistory(response.data.data || []);
    } catch (err) {
      console.error("Listening history error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load listening history."
      );
    } finally {
      setLoading(false);
    }
  };

  // FORMAT DATE
  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="container py-5 text-light">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold">Listening History</h2>
          <p className="text-secondary mb-0">
            Your recently played songs
          </p>
        </div>

        <button
          type="button"
          className="btn btn-success"
          onClick={fetchHistory}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="card bg-dark text-light border-secondary mb-4">
        <div className="card-body">
          <h5 className="mb-1">Total Songs Played</h5>
          <h2 className="text-success fw-bold mb-0">
            {history.length}
          </h2>
        </div>
      </div>

      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-success" />
          <p className="mt-3">
            Loading your music history...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-danger">
          {error}

          <button
            type="button"
            className="btn btn-sm btn-outline-light ms-3"
            onClick={fetchHistory}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div className="text-center py-5">
          <h4>No listening history yet</h4>
          <p className="text-secondary">
            Play a song in your lounge to see it here.
          </p>
        </div>
      )}

      {!loading && !error && history.length > 0 && (
        <div className="row g-3">
          {history.map((song) => (
            <div className="col-12" key={song._id}>
              <div className="card bg-dark text-light border-secondary">
                <div className="card-body d-flex align-items-center gap-3">
                  <img
                    src={
                      song.artworkUrl ||
                      "https://placehold.co/80x80?text=Music"
                    }
                    alt={song.trackName}
                    width="75"
                    height="75"
                    className="rounded"
                    style={{ objectFit: "cover" }}
                  />

                  <div className="flex-grow-1">
                    <h6 className="fw-bold mb-1">
                      {song.trackName}
                    </h6>

                    <p className="text-secondary mb-1">
                      {song.artistName}
                    </p>

                    <small className="text-secondary">
                      {song.albumName || "Unknown Album"}
                    </small>
                  </div>

                  <div className="text-end">
                    <small className="text-secondary">
                      {formatDate(song.playedAt)}
                    </small>

                    {song.lounge?.name && (
                      <div>
                        <small className="text-success">
                          {song.lounge.name}
                        </small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ListeningHistory;
