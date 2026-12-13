import { Link } from "react-router-dom";
import { getDashboardPathForRole, useAuth } from "../context/authContext";

export function Footer() {
  const { user, isAuthenticated } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <p className="footer-logo">SolveSphere</p>
          <p className="footer-tagline">
            Connecting real-world civic challenges with student innovators and faculty mentors.
          </p>
        </div>

        <div className="footer-links-group">
          <div className="footer-col">
            <h4 className="footer-heading">Platform</h4>
            <Link to="/problems">Explore Problems</Link>
            <Link to="/projects">Explore Projects</Link>
            <Link to="/about">About</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">Account</h4>
            {isAuthenticated ? (
              <Link to={getDashboardPathForRole(user?.role)}>My Workspace</Link>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link to="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {year} SolveSphere. All rights reserved.</p>
      </div>
    </footer>
  );
}
