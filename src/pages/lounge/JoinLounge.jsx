
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

function JoinLounge() {
  const navigate = useNavigate();

  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!inviteCode.trim()) {
      setError("Please enter lounge invite code.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/lounges/join", {
        inviteCode: inviteCode.trim().toUpperCase(),
      });

      const { loungeId } = response.data.data;

      if (!loungeId) {
        setError("Lounge ID not received. Please try again.");
        return;
      }

      if (response.data.alreadyJoined) {
        alert("You have already joined this lounge. Opening lounge...");
      } else {
        alert("Joined lounge successfully!");
      }

      navigate(`/lounge/${loungeId}`);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to join lounge. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card bg-dark text-white p-4">

            <h2 className="text-center mb-4">
              Join DJ Lounge
            </h2>

            <p className="text-secondary text-center">
              Enter your lounge invite code.
            </p>

            {error && (
              <div className="alert alert-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="mb-4">
                <label className="form-label">
                  Invite Code
                </label>

                <input
                  type="text"
                  className="form-control text-uppercase"
                  placeholder="ENTER INVITE CODE"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value.toUpperCase());
                    setError("");
                  }}
                  maxLength={8}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-success w-100"
                disabled={loading}
              >
                {loading ? "Joining..." : "Join Lounge"}
              </button>

              <button
                type="button"
                className="btn btn-outline-light w-100 mt-2"
                onClick={() => navigate("/dashboard")}
              >
                Back to Dashboard
              </button>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default JoinLounge;