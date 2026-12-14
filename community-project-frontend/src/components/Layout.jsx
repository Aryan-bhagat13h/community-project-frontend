import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { NavBar } from "../navbar";
import { getDashboardPathForRole, useAuth } from "../context/authContext";
import { Footer } from "./Footer";

export function Layout() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="user-navbar-wrapper">
            <NavBar />
          </div>
          <nav className="auth-nav" aria-label="Account navigation">
            {isAuthenticated ? (
              <>
                <Link to={getDashboardPathForRole(user?.role)} className="public-nav-pill">
                  Dashboard
                </Link>
                <span className="auth-user-badge">
                  {user?.fullname || user?.username} ({user?.role})
                </span>
                <button type="button" onClick={handleLogout} className="btn-secondary">
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `public-nav-pill ${isActive ? "is-active" : ""}`
                  }
                >
                  Login
                </NavLink>
                <Link to="/register" className="btn-primary-link">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
