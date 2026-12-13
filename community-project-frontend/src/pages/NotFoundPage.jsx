import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="page-container">
      <div className="card">
        <h1>404 — Page Not Found</h1>
        <p className="subtitle">The page you are looking for does not exist.</p>
        <div className="actions-row">
          <Link to="/" className="btn-primary-link">
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
