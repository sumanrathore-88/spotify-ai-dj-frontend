
import api from "./api";
import { searchMusicByKeywords } from "./musicService";

// ==========================================
// 1. MOOD-BASED RECOMMENDATIONS
// ==========================================

export const getMoodRecommendations = async (mood) => {
  try {
    const response = await api.get("/recommendations", {
      params: { mood },
    });

    return response.data;
  } catch (error) {
    console.error(
      "Recommendation API Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// ==========================================
// 2. PERSONALIZED RECOMMENDATIONS
// ==========================================

export const getPersonalizedRecommendations = async () => {
  try {
    // Fetch analytics and listening history
    const [analyticsResponse, historyResponse] =
      await Promise.all([
        api.get("/listening-history/analytics"),
        api.get("/listening-history"),
      ]);

    const analytics = analyticsResponse.data.analytics;
    const history = historyResponse.data.data || [];

    if (!analytics) {
      return [];
    }

    // Favourite artists
    const artistKeywords = (analytics.topArtists || [])
      .map((artist) => artist.artistName)
      .filter(Boolean);

    // Favourite songs
    const songKeywords = (analytics.topSongs || [])
      .map((song) => song.trackName)
      .filter(Boolean);

    // Combine search keywords
    const keywords = [
      ...new Set([
        ...artistKeywords,
        ...songKeywords,
      ]),
    ].slice(0, 5);

    if (keywords.length === 0) {
      return [];
    }

    // Search music
    const songs = await searchMusicByKeywords(keywords);

    // Exclude songs already present in listening history
    const playedTrackIds = new Set(
      history.map((song) => String(song.trackId))
    );

    // Remove already played songs
    const unseenSongs = songs.filter(
      (song) => !playedTrackIds.has(String(song.trackId))
    );

    // Remove duplicate title + artist combinations
    const uniqueSongs = Array.from(
      new Map(
        unseenSongs.map((song) => {
          const key = `${(song.trackName || "")
            .toLowerCase()
            .trim()}-${(song.artistName || "")
            .toLowerCase()
            .trim()}`;

          return [key, song];
        })
      ).values()
    );

    // Prefer songs with playable previews
    const rankedSongs = uniqueSongs
      .map((song) => ({
        ...song,
        recommendationScore:
          (song.recommendationScore || 0) +
          (song.previewUrl ? 5 : 0),
      }))
      .sort(
        (a, b) =>
          b.recommendationScore - a.recommendationScore
      );

    return rankedSongs.slice(0, 12);
  } catch (error) {
    console.error(
      "Personalized Recommendation Error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        "Unable to load personalized recommendations.",
      {
        cause: error,
      }
    );
  }
};
