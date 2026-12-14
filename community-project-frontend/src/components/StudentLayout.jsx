import { useEffect, useState } from "react";
import {
  Bell,
  Bookmark,
  Compass,
  FolderKanban,
  GraduationCap,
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
import { getTeamMentor } from "../api/mentors.api";
import { listMyProposals } from "../api/proposals.api";
import { listMyTeams, listTeamJoinRequests } from "../api/teams.api";
import { useAuth } from "../context/authContext";
import { useNotifications } from "../context/notificationContext";

const NAV_ITEMS = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/problems", label: "Explore Problems", icon: Compass },
  { to: "/student/saved-problems", label: "Saved Problems", icon: Bookmark },
  { to: "/student/projects", label: "My Projects", icon: FolderKanban },
  { to: "/student/team", label: "My Team", icon: Users },
  { to: "/student/students", label: "Find Students", icon: User },
  { to: "/student/faculty", label: "Find Faculty", icon: GraduationCap },
  { to: "/student/mentorship", label: "Mentorship", icon: Sparkles },
  { to: "/student/profile", label: "Profile", icon: User },
];

export function StudentLayout() {
  const { user, profile, logout } = useAuth();
  const avatarUrl = profile?.profilePhoto || profile?.profile?.profilePhoto;
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingBadges, setPendingBadges] = useState({
    team: false,
    mentorship: false,
    projects: false,
  });

  useEffect(() => {
    let active = true;
    const currentUserId = user?._id || user?.id;

    Promise.allSettled([listMyTeams(), listMyProposals()]).then(
      async ([teamsRes, propsRes]) => {
        if (!active) return;

        const teams =
          teamsRes.status === "fulfilled"
            ? Array.isArray(teamsRes.value?.data)
              ? teamsRes.value.data
              : teamsRes.value?.data?.teams || []
            : [];

        const props =
          propsRes.status === "fulfilled"
            ? Array.isArray(propsRes.value?.data)
              ? propsRes.value.data
              : propsRes.value?.data?.proposals || []
            : [];
        const hasPendingRevisions = props.some(
          (p) => p.status === "needs_revision"
        );

        let hasPendingMentorship = false;
        let hasPendingTeamRequests = false;

        if (teams.length > 0) {
          const firstTeam = teams[0];
          const firstTid = firstTeam._id || firstTeam.id;
          const leaderId =
            typeof firstTeam.leader === "object"
              ? firstTeam.leader?._id || firstTeam.leader?.id
              : firstTeam.leader;

          const checks = [getTeamMentor(firstTid)];
          if (currentUserId && String(leaderId) === String(currentUserId)) {
            checks.push(listTeamJoinRequests(firstTid));
          }

          const [mentorRes, joinRes] = await Promise.allSettled(checks);
          if (!active) return;

          if (mentorRes.status === "fulfilled") {
            hasPendingMentorship = mentorRes.value?.data?.status === "pending";
          }
          if (joinRes && joinRes.status === "fulfilled") {
            const reqs = Array.isArray(joinRes.value?.data)
              ? joinRes.value.data
              : joinRes.value?.data?.requests || [];
            hasPendingTeamRequests = reqs.length > 0;
          }
        }

        if (active) {
          setPendingBadges({
            team: hasPendingTeamRequests,
            mentorship: hasPendingMentorship,
            projects: hasPendingRevisions,
          });
        }
      }
    );

    return () => {
      active = false;
    };
  }, [location.pathname, user]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="portal-shell portal-student">
      {/* Mobile Overlay */}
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
              (user?.fullname || user?.username || "S").charAt(0).toUpperCase()
            )}
          </div>
          <div className="sidebar-user-info">
            <p className="sidebar-user-name">{user?.fullname || user?.username}</p>
            <p className="sidebar-user-role">Student Portal</p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Student Portal Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const showDot =
              (item.to === "/student/team" && pendingBadges.team) ||
              (item.to === "/student/mentorship" && pendingBadges.mentorship) ||
              (item.to === "/student/projects" && pendingBadges.projects);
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
            to="/student/notifications"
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
          <button type="button" onClick={handleLogout} className="sidebar-link sidebar-logout">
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
            <span className="portal-topbar-title">Student / Innovator Workspace</span>
          </div>

          <div className="portal-topbar-right">
            <Link
              to="/student/notifications"
              className="topbar-icon-link"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 ? (
                <span className="topbar-count">{unreadCount}</span>
              ) : null}
            </Link>
            <Link to="/student/profile" className="topbar-profile-pill">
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
