
import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="container text-center py-5">
      <h1 className="display-3 fw-bold">
        Welcome to AI DJ Studio
      </h1>

      <p className="text-secondary mt-3">
        Collaborative Live Queue Curation
        & Sentiment-Aware Audio Engine
      </p>

      <div className="mt-4">
        <Link to="/login" className="btn btn-outline-light me-2">
          Login
        </Link>

        <Link to="/register" className="btn btn-success">
          Get Started
        </Link>
      </div>
    </div>
  );
}

export default Home;