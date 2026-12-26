
import axios from "axios";

const musicApi = axios.create({
  baseURL: "https://itunes.apple.com",
  timeout: 15000,
});

// Search using one keyword
export const searchMusic = async (searchTerm) => {
  try {
    const response = await musicApi.get("/search", {
      params: {
        term: searchTerm,
        media: "music",
        entity: "song",
        limit: 20,
      },
    });

    return response.data.results || [];
  } catch (error) {
    console.error("Music Search Error:", error);

    throw new Error("Unable to search music.", {
      cause: error,
    });
  }
};

// Search using multiple keywords
export const searchMusicByKeywords = async (keywords = []) => {
  try {
    if (!Array.isArray(keywords) || keywords.length === 0) {
      return [];
    }

    const searchPromises = keywords.map((keyword) =>
      searchMusic(keyword)
    );

    const results = await Promise.all(searchPromises);

    const allSongs = results.flat();

    // Remove duplicate songs
    const uniqueSongs = Array.from(
      new Map(
        allSongs.map((song) => [song.trackId, song])
      ).values()
    );

    return rankSongs(uniqueSongs, keywords);
  } catch (error) {
    console.error("Multiple Keyword Search Error:", error);

    throw new Error("Unable to fetch mood-based songs.", {
      cause: error,
    });
  }
};

// SMART SONG RANKING
export const rankSongs = (songs = [], keywords = []) => {
  const normalizedKeywords = keywords.map((keyword) =>
    keyword.toLowerCase().trim()
  );

  return songs
    .map((song) => {
      const trackName = (song.trackName || "").toLowerCase();
      const artistName = (song.artistName || "").toLowerCase();
      const collectionName = (
        song.collectionName || ""
      ).toLowerCase();

      let score = 0;

      normalizedKeywords.forEach((keyword) => {
        if (trackName.includes(keyword)) score += 10;
        if (artistName.includes(keyword)) score += 5;
        if (collectionName.includes(keyword)) score += 3;
      });

      // Prefer songs that have preview availability
      if (song.previewUrl) score += 2;

      return {
        ...song,
        recommendationScore: score,
      };
    })
    .sort(
      (a, b) =>
        b.recommendationScore - a.recommendationScore
    );
};
