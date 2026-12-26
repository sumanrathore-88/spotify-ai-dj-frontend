
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Pages
import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Dashboard from "./pages/dashboard/Dashboard";
import Lounge from "./pages/lounge/Lounge";

import CreateLounge from "./pages/lounge/CreateLounge";

import JoinLounge from "./pages/lounge/JoinLounge";
import ListeningHistory from "./pages/listening/ListeningHistory";
import Analytics from "./pages/analytics/Analytics";


// Protected Route
import ProtectedRoute from "./routes/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>

      {/* Navbar */}
      <nav className="navbar navbar-dark bg-dark px-4 py-3">
        <span className="navbar-brand fw-bold">
          <span className="text-success">SPOTIFY</span> AI DJ STUDIO
        </span>
      </nav>

      {/* Application Routes */}
      <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />
          <Route path="/create-lounge" element={<CreateLounge />} />
          <Route path="/join-lounge" element={<JoinLounge />} />


          <Route
            path="/lounge/:loungeId"
            element={<Lounge />}
          />

        </Route>

        {/* 404 Page */}
        <Route
          path="*"
          element={
            <h2 className="text-center mt-5">
              404 - Page Not Found
            </h2>
          }
        />
        <Route
          path="/listening-history"
          element={<ListeningHistory />}
        />
        <Route
          path="/analytics"
          element={<Analytics />}
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;
