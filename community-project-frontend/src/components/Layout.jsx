import { Link, Outlet, useNavigate } from "react-router-dom";
import { NavBar } from "../navbar";
import { getDashboardPathForRole, useAuth } from "../context/authContext";
import { Footer } from "./Footer";

const NAVBAR_ROUTE_MAP = {
  solvesphere: "/",
  home: "/",
  "explore problems": "/problems",
  projects: "/projects",
  about: "/about",
};

export function Layout() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleNavbarClick = (event) => {
    const label = event.target?.textContent?.trim().toLowerCase();
    const targetRoute = NAVBAR_ROUTE_MAP[label];
    if (targetRoute) {
      navigate(targetRoute);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="user-navbar-wrapper" onClick={handleNavbarClick}>
            <NavBar />
          </div>
          <nav className="auth-nav" aria-label="Account navigation">
            {isAuthenticated ? (
              <>
                <Link to={getDashboardPathForRole(user?.role)} className="nav-link">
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
                <Link to="/login" className="nav-link">
                  Login
                </Link>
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
