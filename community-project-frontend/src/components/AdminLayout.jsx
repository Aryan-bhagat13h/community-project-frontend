import { useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  Compass,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { useNotifications } from "../context/notificationContext";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/problems", label: "Problems", icon: Compass },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban },
  { to: "/admin/submissions", label: "Submissions", icon: ClipboardList },
  { to: "/admin/reviewers", label: "Reviewers", icon: UserCheck },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: Activity },
  { to: "/admin/profile", label: "Profile", icon: User },
];

export function AdminLayout() {
  const { user, profile, logout } = useAuth();
  const avatarUrl = profile?.profilePhoto || profile?.profile?.profilePhoto;
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="portal-shell portal-admin">
      {sidebarOpen ? (
        <div
          className="portal-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside className={`portal-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand">
            SolveSphere
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-user-card">
          <div className="sidebar-avatar" aria-hidden="true">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="sidebar-avatar-img" />
            ) : (
              <Shield size={16} />
            )}
          </div>
          <div className="sidebar-user-info">
            <p className="sidebar-user-name">{user?.fullname || user?.username}</p>
            <p className="sidebar-user-role">
              {user?.role === "super_admin" ? "Super Admin" : "Administrator"}
            </p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Admin Portal Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "is-active" : ""}`
                }
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <NavLink
            to="/admin/notifications"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "is-active" : ""}`
            }
          >
            <Bell size={17} aria-hidden="true" />
            <span>Notifications</span>
            {unreadCount > 0 ? (
              <span className="sidebar-badge">{unreadCount}</span>
            ) : null}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <Link to="/" className="sidebar-link">
            <Home size={17} aria-hidden="true" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-link sidebar-logout"
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <div className="portal-topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <span className="portal-topbar-title">Admin Control Center</span>
          </div>

          <div className="portal-topbar-right">
            <Link
              to="/admin/notifications"
              className="topbar-icon-link"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 ? (
                <span className="topbar-count">{unreadCount}</span>
              ) : null}
            </Link>
            <Link to="/admin/profile" className="topbar-profile-pill">
              {user?.fullname || user?.username}
            </Link>
          </div>
        </header>

        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
