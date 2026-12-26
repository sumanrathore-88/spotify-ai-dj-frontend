

const moods = [
  { name: "Party", emoji: "🎉", value: "party" },
  { name: "Romantic", emoji: "❤️", value: "romantic" },
  { name: "Relax", emoji: "🌿", value: "relax" },
  { name: "Energetic", emoji: "⚡", value: "energetic" },
];

const MoodSelector = ({
  selectedMood,
  onMoodSelect,
  loading,
  suggestedMood,
}) => {
  const suggestedMoodDetails = moods.find(
    (mood) => mood.value === suggestedMood
  );

  return (
    <div className="card bg-dark text-white border-secondary p-3 mb-4">

      <h5 className="mb-3">
        🎧 Choose Your Mood
      </h5>

      <p className="text-secondary">
        Select your mood to get music recommendations.
      </p>

      {/* Smart Mood Suggestion */}
      {suggestedMoodDetails && (
        <div className="border border-success rounded p-3 mb-3">
          <p className="text-success fw-bold mb-2">
            ✨ Suggested Mood
          </p>

          <p className="mb-2">
            Based on your current music preference, try{" "}
            {suggestedMoodDetails.emoji}{" "}
            {suggestedMoodDetails.name}.
          </p>

          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() =>
              onMoodSelect(suggestedMoodDetails.value)
            }
            disabled={loading}
          >
            Try Suggested Mood
          </button>
        </div>
      )}

      {/* Mood Buttons */}
      <div className="d-flex flex-wrap gap-2">

        {moods.map((mood) => (
          <button
            key={mood.value}
            type="button"
            className={`btn ${
              selectedMood === mood.value
                ? "btn-success"
                : "btn-outline-light"
            }`}
            onClick={() => onMoodSelect(mood.value)}
            disabled={loading}
          >
            {mood.emoji} {mood.name}
          </button>
        ))}

      </div>

      {loading && (
        <p className="text-info mt-3 mb-0">
          Finding recommendations...
        </p>
      )}

    </div>
  );
};

export default MoodSelector;
