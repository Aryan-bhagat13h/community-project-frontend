import { useEffect, useState } from "react";
import {
  Bell,
  ClipboardCheck,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  getPrototypeReviewQueue,
  listAssignedFinalReports,
  listAssignedTestReports,
  listFacultyMentorshipRequests,
  listFacultyProposals,
} from "../api/faculty.api";
import { useAuth } from "../context/authContext";
import { useNotifications } from "../context/notificationContext";

const NAV_ITEMS = [
  { to: "/faculty/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/faculty/mentorship", label: "Mentorship Requests", icon: Sparkles },
  { to: "/faculty/students", label: "My Students", icon: Users },
  { to: "/faculty/projects", label: "Assigned Projects", icon: FolderKanban },
  { to: "/faculty/reviews", label: "Review Center", icon: ClipboardCheck },
  { to: "/faculty/profile", label: "Profile", icon: User },
];

export function FacultyLayout() {
  const { user, profile, logout } = useAuth();
  const avatarUrl = profile?.profilePhoto || profile?.profile?.profilePhoto;
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingBadges, setPendingBadges] = useState({
    mentorship: false,
    reviews: false,
  });

  useEffect(() => {
    let active = true;
    const isPending = (s) =>
      ["submitted", "under_review", "resubmitted", "pending"].includes(
        String(s || "").toLowerCase()
      );
    const toList = (res, keys) => {
      if (res.status !== "fulfilled") return [];
      const d = res.value?.data;
      if (Array.isArray(d)) return d;
      for (const k of keys) {
        if (Array.isArray(d?.[k])) return d[k];
      }
      return [];
    };

    Promise.allSettled([
      listFacultyMentorshipRequests(),
      listFacultyProposals(),
      getPrototypeReviewQueue(),
      listAssignedTestReports(),
      listAssignedFinalReports(),
    ]).then(([reqRes, propRes, protoRes, testRes, finalRes]) => {
      if (!active) return;
      const reqs = toList(reqRes, ["requests"]);
      const hasPendingMentorship = reqs.some(
        (r) => String(r.status || "pending").toLowerCase() === "pending"
      );

      const props = toList(propRes, ["proposals"]);
      const protos = toList(protoRes, ["queue", "prototypes"]);
      const tests = toList(testRes, ["testReports", "reports"]);
      const finals = toList(finalRes, ["finalReports", "reports"]);

      const hasPendingReviews =
        props.some((p) => isPending(p.status)) ||
        protos.length > 0 ||
        tests.some((t) => isPending(t.reviewStatus || t.status)) ||
        finals.some((f) => isPending(f.reviewStatus || f.status));

      setPendingBadges({ mentorship: hasPendingMentorship, reviews: hasPendingReviews });
    });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="portal-shell portal-faculty">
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
              (user?.fullname || user?.username || "F").charAt(0).toUpperCase()
            )}
          </div>
          <div className="sidebar-user-info">
            <p className="sidebar-user-name">{user?.fullname || user?.username}</p>
            <p className="sidebar-user-role">Faculty / Mentor</p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Faculty Portal Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const showDot =
              (item.to === "/faculty/mentorship" && pendingBadges.mentorship) ||
              (item.to === "/faculty/reviews" && pendingBadges.reviews);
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
                {showDot ? <span className="pending-dot" aria-label="Pending items" /> : null}
              </NavLink>
            );
          })}
          <NavLink
            to="/faculty/notifications"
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
            <span className="portal-topbar-title">Faculty / Mentor Workspace</span>
          </div>

          <div className="portal-topbar-right">
            <Link
              to="/faculty/notifications"
              className="topbar-icon-link"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 ? (
                <span className="topbar-count">{unreadCount}</span>
              ) : null}
            </Link>
            <Link to="/faculty/profile" className="topbar-profile-pill">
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
