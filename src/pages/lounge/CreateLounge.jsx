
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

function CreateLounge() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    isPrivate: true,
    maxMembers: 10,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdLounge, setCreatedLounge] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");

  // Handle form changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Create lounge
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await api.post("/lounges", {
        ...formData,
        maxMembers: Number(formData.maxMembers),
      });

      if (!response.data?.success || !response.data?.data) {
        throw new Error("Invalid lounge creation response.");
      }

      const lounge = response.data.data;

      if (!lounge._id || !lounge.inviteCode) {
        throw new Error(
          "Lounge created, but invite code details are missing."
        );
      }

      setCreatedLounge(lounge);
    } catch (err) {
      console.error("Create Lounge Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create lounge. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Copy invite code
  const copyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(
        createdLounge.inviteCode
      );

      setCopyMessage("Invite code copied successfully!");

      setTimeout(() => {
        setCopyMessage("");
      }, 3000);
    } catch (error) {
      console.error("Copy Error:", error);
      setCopyMessage(
        "Copy failed. Please select and copy the code manually."
      );
    }
  };

  // Successful lounge creation screen
  if (createdLounge) {
    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="card bg-dark text-white p-4 text-center">

              <div className="mb-3">
                <h1 className="text-success">✓</h1>
                <h2 className="text-success">
                  Lounge Created Successfully!
                </h2>
              </div>

              <p className="text-secondary">
                Your DJ Lounge is ready. Share this invite
                code with your friends.
              </p>

              <div className="border border-success rounded p-4 my-3">
                <p className="text-secondary mb-2">
                  Your Lounge Invite Code
                </p>

                <h2 className="text-success fw-bold">
                  {createdLounge.inviteCode}
                </h2>
              </div>

              <button
                type="button"
                className="btn btn-success w-100 mb-2"
                onClick={copyInviteCode}
              >
                Copy Invite Code
              </button>

              {copyMessage && (
                <p className="text-success small">
                  {copyMessage}
                </p>
              )}

              <div className="card bg-secondary text-white p-3 my-3">
                <h5>{createdLounge.name}</h5>

                <p className="mb-1">
                  {createdLounge.description ||
                    "No description provided."}
                </p>

                <small>
                  Maximum Members: {createdLounge.maxMembers}
                </small>
              </div>

              <button
                type="button"
                className="btn btn-outline-light w-100 mb-2"
                onClick={() =>
                  navigate(`/lounge/${createdLounge._id}`)
                }
              >
                Open My Lounge
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary w-100"
                onClick={() => navigate("/dashboard")}
              >
                Back to Dashboard
              </button>

            </div>
          </div>
        </div>
      </div>
    );
  }

  // Create lounge form
  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7">
          <div className="card bg-dark text-white p-4">

            <h2 className="mb-4">
              Create Your DJ Lounge
            </h2>

            {error && (
              <div className="alert alert-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* Lounge Name */}
              <div className="mb-3">
                <label className="form-label">
                  Lounge Name
                </label>

                <input
                  type="text"
                  name="name"
                  className="form-control"
                  placeholder="Example: Bollywood Party"
                  value={formData.name}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={50}
                  required
                />
              </div>

              {/* Description */}
              <div className="mb-3">
                <label className="form-label">
                  Description
                </label>

                <textarea
                  name="description"
                  className="form-control"
                  placeholder="Describe your lounge..."
                  value={formData.description}
                  onChange={handleChange}
                  maxLength={200}
                  rows={3}
                />
              </div>

              {/* Maximum Members */}
              <div className="mb-3">
                <label className="form-label">
                  Maximum Members
                </label>

                <select
                  name="maxMembers"
                  className="form-select"
                  value={formData.maxMembers}
                  onChange={handleChange}
                >
                  {[2, 5, 10, 15, 20, 30, 50].map(
                    (num) => (
                      <option key={num} value={num}>
                        {num} Members
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Private Lounge */}
              <div className="form-check mb-4">
                <input
                  type="checkbox"
                  name="isPrivate"
                  className="form-check-input"
                  checked={formData.isPrivate}
                  onChange={handleChange}
                  id="privateLounge"
                />

                <label
                  className="form-check-label"
                  htmlFor="privateLounge"
                >
                  Make this lounge private
                </label>
              </div>

              {/* Create Button */}
              <button
                type="submit"
                className="btn btn-success w-100"
                disabled={loading}
              >
                {loading
                  ? "Creating Lounge..."
                  : "Create Lounge"}
              </button>

              {/* Back Button */}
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

export default CreateLounge;
