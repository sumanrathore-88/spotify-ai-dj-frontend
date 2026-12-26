
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import { clearCredentials } from "../../redux/authSlice";

function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.auth);

  // Logout functionality
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    dispatch(clearCredentials());

    navigate("/login", { replace: true });
  };

  // Dashboard navigation
  const dashboardItems = [
    {
      title: "Create Lounge",
      path: "/create-lounge",
      icon: "🎧",
    },
    {
      title: "Join Lounge",
      path: "/join-lounge",
      icon: "🎵",
    },
    {
      title: "Music Library",
      path: null,
      icon: "🎼",
    },
    {
      title: "Listening History",
      path: "/listening-history",
      icon: "🕒",
    },
    {
      title: "AI DJ Analytics",
      path: "/analytics",
      icon: "📊",
    },
  ];

  return (
    <div className="container py-5">

      {/* Dashboard Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1>DJ Dashboard</h1>
          <p className="text-secondary mb-0">
            Manage your music and DJ Lounges.
          </p>
        </div>

        <button
          className="btn btn-danger"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>

      {/* User Profile */}
      <div className="card bg-dark text-white p-4 mb-4">
        <h4>
          Welcome, {user?.name || "DJ User"}!
        </h4>

        <p className="text-secondary mb-1">
          Email: {user?.email || "Not available"}
        </p>

        <p className="text-secondary mb-0">
          Role: {user?.role || "listener"}
        </p>
      </div>

      {/* Dashboard Features */}
      <div className="row g-3 mt-3">
        {dashboardItems.map((item) => (
          <div className="col-md-3" key={item.title}>
            <div
              className="card bg-dark text-white p-4 h-100"
              role="button"
              tabIndex={item.path ? 0 : -1}
              onClick={() => {
                if (item.path) {
                  navigate(item.path);
                }
              }}
              onKeyDown={(event) => {
                if (
                  item.path &&
                  (event.key === "Enter" || event.key === " ")
                ) {
                  event.preventDefault();
                  navigate(item.path);
                }
              }}
              style={{
                cursor: item.path ? "pointer" : "not-allowed",
                transition: "0.2s",
                border: "1px solid #343a40",
              }}
            >
              <h5 className="mb-0">
                <span className="me-2">{item.icon}</span>
                {item.title}
              </h5>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}

export default Dashboard;
