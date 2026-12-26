
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

function Analytics() {
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [profile, setProfile] = useState(null);
  const [insights, setInsights] = useState([]);
  const [insightStats, setInsightStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch all analytics data
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        analyticsResponse,
        profileResponse,
        insightsResponse,
      ] = await Promise.all([
        api.get("/listening-history/analytics"),
        api.get("/listening-history/profile"),
        api.get("/listening-history/smart-insights"),
      ]);

      setAnalytics(analyticsResponse.data.analytics);
      setProfile(profileResponse.data.profile);
      setInsights(insightsResponse.data.insights || []);
      setInsightStats(insightsResponse.data.statistics || null);

    } catch (err) {
      console.error("Analytics Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  // INITIAL ANALYTICS LOAD
  useEffect(() => {
    let cancelled = false;

    const loadAnalytics = async () => {
      try {
        const [
          analyticsResponse,
          profileResponse,
          insightsResponse,
        ] = await Promise.all([
          api.get("/listening-history/analytics"),
          api.get("/listening-history/profile"),
          api.get("/listening-history/smart-insights"),
        ]);

        if (!cancelled) {
          setAnalytics(analyticsResponse.data.analytics);
          setProfile(profileResponse.data.profile);
          setInsights(insightsResponse.data.insights || []);
          setInsightStats(insightsResponse.data.statistics || null);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Analytics Error:", err);
          setError(
            err.response?.data?.message ||
              "Unable to load analytics."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="container text-center text-light py-5">
        <div className="spinner-border text-success" />
        <p className="mt-3">
          Loading your AI DJ analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container text-light py-5">
        <div className="alert alert-danger">{error}</div>

        <button
          className="btn btn-success"
          onClick={fetchAnalytics}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="container py-5 text-light">

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h2 className="fw-bold">
            AI DJ Analytics
          </h2>

          <p className="text-secondary">
            Understand your music listening patterns.
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            className="btn btn-success"
            onClick={fetchAnalytics}
          >
            Refresh
          </button>

          <button
            className="btn btn-outline-light"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Main Statistics */}
      <div className="row g-3 mb-4">

        <div className="col-md-6">
          <div className="card bg-dark text-light border-secondary p-4 h-100">
            <p className="text-secondary">
              Total Songs Played
            </p>

            <h1 className="text-success fw-bold">
              {analytics?.totalSongsPlayed || 0}
            </h1>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card bg-dark text-light border-secondary p-4 h-100">
            <p className="text-secondary">
              Unique Artists
            </p>

            <h1 className="text-success fw-bold">
              {analytics?.totalUniqueArtists || 0}
            </h1>
          </div>
        </div>

      </div>

      {/* AI DJ Smart Insights */}
      <div className="card bg-dark text-light border-success p-4 mb-4">

        <h4 className="mb-2">
          ✨ AI DJ Smart Insights
        </h4>

        <p className="text-secondary">
          Discover interesting facts about your listening habits.
        </p>

        {insights.length > 0 ? (
          <div className="row g-3 mt-1">

            {insights.map((insight, index) => (
              <div
                className="col-md-6"
                key={index}
              >
                <div className="border border-secondary rounded p-3 h-100">
                  <span className="text-success fw-bold">
                    Insight {index + 1}
                  </span>

                  <p className="mb-0 mt-2">
                    {insight}
                  </p>
                </div>
              </div>
            ))}

          </div>
        ) : (
          <p className="text-secondary">
            Play more songs to generate insights.
          </p>
        )}

        {insightStats?.topArtist && (
          <div className="border border-success rounded p-3 mt-3">
            <h5 className="text-success">
              Your Most Played Artist
            </h5>

            <h4>
              {insightStats.topArtist.name}
            </h4>

            <p className="text-secondary mb-0">
              {insightStats.topArtist.plays} plays
            </p>
          </div>
        )}

      </div>

      {/* Music Preference Profile */}
      <div className="card bg-dark text-light border-success p-4 mb-4">

        <h4 className="mb-3">
          🎧 Your Music Preference Profile
        </h4>

        <div className="row g-3 mb-4">

          <div className="col-md-4">
            <div className="border border-secondary rounded p-3">
              <p className="text-secondary">
                Songs Played
              </p>
              <h3 className="text-success">
                {profile?.totalSongsPlayed || 0}
              </h3>
            </div>
          </div>

          <div className="col-md-4">
            <div className="border border-secondary rounded p-3">
              <p className="text-secondary">
                Unique Songs
              </p>
              <h3 className="text-success">
                {profile?.totalUniqueSongs || 0}
              </h3>
            </div>
          </div>

          <div className="col-md-4">
            <div className="border border-secondary rounded p-3">
              <p className="text-secondary">
                Unique Albums
              </p>
              <h3 className="text-success">
                {profile?.totalUniqueAlbums || 0}
              </h3>
            </div>
          </div>

        </div>

        <h5>Favourite Artists</h5>

        <div className="d-flex flex-wrap gap-2 mt-2">
          {profile?.favouriteArtists?.length > 0 ? (
            profile.favouriteArtists.map((artist) => (
              <span
                key={artist}
                className="badge bg-success text-dark p-2"
              >
                {artist}
              </span>
            ))
          ) : (
            <p className="text-secondary">
              No artist data available.
            </p>
          )}
        </div>

      </div>

      {/* Top Artists */}
      <div className="card bg-dark text-light border-secondary p-4 mb-4">

        <h4 className="mb-3">
          🎤 Top Artists
        </h4>

        {analytics?.topArtists?.length > 0 ? (
          analytics.topArtists.map((artist, index) => (
            <div
              key={artist.artistName}
              className="d-flex justify-content-between border-bottom border-secondary py-3"
            >
              <span>
                {index + 1}. {artist.artistName}
              </span>

              <span className="text-success">
                {artist.totalPlays} plays
              </span>
            </div>
          ))
        ) : (
          <p className="text-secondary">
            No artist data available.
          </p>
        )}

      </div>

      {/* Most Played Songs */}
      <div className="card bg-dark text-light border-secondary p-4 mb-4">

        <h4 className="mb-3">
          🎵 Most Played Songs
        </h4>

        {analytics?.topSongs?.length > 0 ? (
          analytics.topSongs.map((song) => (
            <div
              key={song._id}
              className="d-flex align-items-center gap-3 border-bottom border-secondary py-3"
            >
              <img
                src={
                  song.artworkUrl ||
                  "https://placehold.co/60x60?text=Music"
                }
                alt={song.trackName}
                width="55"
                height="55"
                className="rounded"
                style={{ objectFit: "cover" }}
              />

              <div className="flex-grow-1">
                <strong>{song.trackName}</strong>

                <p className="text-secondary mb-0">
                  {song.artistName}
                </p>
              </div>

              <span className="text-success">
                {song.totalPlays} plays
              </span>
            </div>
          ))
        ) : (
          <p className="text-secondary">
            No song data available.
          </p>
        )}

      </div>

      {/* Recent Activity */}
      <div className="card bg-dark text-light border-secondary p-4">

        <h4 className="mb-3">
          🕒 Recent Listening Activity
        </h4>

        {analytics?.recentActivity?.length > 0 ? (
          analytics.recentActivity.map((song, index) => (
            <div
              key={`${song.trackName}-${song.playedAt}-${index}`}
              className="border-bottom border-secondary py-3"
            >
              <strong>{song.trackName}</strong>

              <p className="text-secondary mb-1">
                {song.artistName}
              </p>

              <small className="text-secondary">
                {new Date(song.playedAt).toLocaleString("en-IN")}
              </small>
            </div>
          ))
        ) : (
          <p className="text-secondary">
            No recent activity.
          </p>
        )}

      </div>

    </div>
  );
}

export default Analytics;
