import { Link } from "react-router-dom";
import { getDashboardPathForRole, useAuth } from "../context/authContext";

export function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <section className="page-container">
      <div className="card">
        <h1>403 — Unauthorized</h1>
        <p className="subtitle">
          You do not have permission to access this page.
          {user?.role ? (
            <>
              {" "}
              Your current role is <code>{user.role}</code>.
            </>
          ) : null}
        </p>
        <div className="actions-row">
          <Link to="/" className="btn-secondary-link">
            Go Home
          </Link>
          {isAuthenticated && (
            <Link to={getDashboardPathForRole(user?.role)} className="btn-primary-link">
              Go to My Dashboard
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
