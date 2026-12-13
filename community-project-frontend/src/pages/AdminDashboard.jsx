import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Compass,
  FolderKanban,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getAdminRecentActivity,
  getAdminStats,
  listAdminProblems,
  listAdminUsers,
  listFacultyVerifications,
  listReporterVerifications,
} from "../api/admin.api";
import { listNotifications } from "../api/notifications.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [recentProblems, setRecentProblems] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [pendingFaculty, setPendingFaculty] = useState(0);
  const [pendingReporters, setPendingReporters] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [
        statsRes,
        actRes,
        probRes,
        userRes,
        facRes,
        repRes,
        notifRes,
      ] = await Promise.allSettled([
        getAdminStats(),
        getAdminRecentActivity(6),
        listAdminProblems({ limit: 5 }),
        listAdminUsers({ limit: 5 }),
        listFacultyVerifications({ verificationStatus: "pending", limit: 50 }),
        listReporterVerifications({ verificationStatus: "pending", limit: 50 }),
        listNotifications({ limit: 5 }),
      ]);

      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value?.data || null);
      } else {
        setError("Could not load platform statistics from the backend.");
      }
      if (actRes.status === "fulfilled") {
        setActivities(actRes.value?.data?.activities || []);
      }
      if (probRes.status === "fulfilled") {
        setRecentProblems(probRes.value?.data?.problems || []);
      }
      if (userRes.status === "fulfilled") {
        setRecentUsers(userRes.value?.data?.users || []);
      }
      if (facRes.status === "fulfilled") {
        const profiles = facRes.value?.data?.profiles || [];
        const pendingOnly = profiles.filter(
          (p) => (p.verificationStatus || (p.isVerified ? "verified" : "pending")) === "pending"
        );
        setPendingFaculty(
          facRes.value?.data?.pagination?.total ?? pendingOnly.length
        );
      }
      if (repRes.status === "fulfilled") {
        const profiles = repRes.value?.data?.profiles || [];
        const pendingOnly = profiles.filter(
          (p) => (p.verificationStatus || (p.isVerified ? "verified" : "pending")) === "pending"
        );
        setPendingReporters(
          repRes.value?.data?.pagination?.total ?? pendingOnly.length
        );
      }
      if (notifRes.status === "fulfilled") {
        setNotifications(notifRes.value?.data?.notifications || []);
        setUnreadCount(notifRes.value?.data?.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
  }, [loadDashboard]);

  if (loading) {
    return <LoadingState message="Loading admin control center..." />;
  }

  const pick = (...paths) => {
    for (const path of paths) {
      const val = Array.isArray(path)
        ? path.reduce((acc, key) => acc?.[key], stats)
        : stats?.[path];
      if (val !== undefined && val !== null) return val;
    }
    return "—";
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">
            Admin Overview ({user?.role === "super_admin" ? "Super Admin" : "Admin"})
          </h1>
          <p className="portal-subtitle">
            Platform-wide users, problem verification queue, active projects, and audit activity.
          </p>
        </div>
        <div className="portal-header-actions">
          <Link to="/admin/problems" className="btn-secondary-link">
            <Compass size={16} aria-hidden="true" />
            Verify Problems
          </Link>
          <Link to="/admin/analytics" className="btn-primary-link">
            <BarChart3 size={16} aria-hidden="true" />
            View Analytics
          </Link>
        </div>
      </div>

      {/* User & Role Stats */}
      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{pick("totalUsers", "usersCount", ["users", "total"])}</span>
          <span className="stat-label">Registered Users</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("totalStudents", "studentsCount", ["users", "students"], ["users", "byRole", "student"])}</span>
          <span className="stat-label">Students</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("totalFaculty", "facultyCount", ["users", "faculty"], ["users", "byRole", "faculty"])}</span>
          <span className="stat-label">Faculty Members</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("totalReporters", "reportersCount", ["users", "reporters"], ["users", "byRole", "reporter"])}</span>
          <span className="stat-label">Reporters</span>
        </div>
      </div>

      {/* Problem & Project Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{pick("totalProblems", "problemsSubmitted", ["problems", "total"])}</span>
          <span className="stat-label">Total Problems</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("pendingProblems", "pendingVerification", ["problems", "pending"])}</span>
          <span className="stat-label">Pending Verification</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("verifiedProblems", ["problems", "verified"])}</span>
          <span className="stat-label">Verified Problems</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("rejectedProblems", ["problems", "rejected"])}</span>
          <span className="stat-label">Rejected Problems</span>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{pick("activeProjects", "totalProjects", ["projects", "active"], ["projects", "total"])}</span>
          <span className="stat-label">Active Projects</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pick("completedProjects", ["projects", "completed"])}</span>
          <span className="stat-label">Completed Projects</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pendingFaculty}</span>
          <span className="stat-label">Pending Faculty Verifications</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pendingReporters}</span>
          <span className="stat-label">Pending Reporter Verifications</span>
        </div>
      </div>

      {/* Pending Admin Actions */}
      <section className="card">
        <div className="card-header-row">
          <h2>
            <ShieldAlert size={18} aria-hidden="true" /> Pending Admin Actions
          </h2>
        </div>
        <div className="actions-row" style={{ marginTop: 0 }}>
          <Link to="/admin/problems" className="btn-secondary-link">
            Problem Verification Queue
          </Link>
          <Link to="/admin/users" className="btn-secondary-link">
            Faculty Verifications ({pendingFaculty}) &amp; Reporter Verifications ({pendingReporters})
          </Link>
          <Link to="/admin/submissions" className="btn-secondary-link">
            Monitor Submissions
          </Link>
          <Link to="/admin/reviewers" className="btn-secondary-link">
            Assign Reviewers
          </Link>
        </div>
      </section>

      <div className="portal-two-col">
        {/* Recent Problems */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <FolderKanban size={18} aria-hidden="true" /> Recently Submitted Problems
            </h2>
            <Link to="/admin/problems" className="inline-link">
              View all
            </Link>
          </div>
          {recentProblems.length === 0 ? (
            <EmptyState title="No problems submitted" description="" />
          ) : (
            <ul className="compact-list">
              {recentProblems.map((p) => {
                const pid = p._id || p.id;
                return (
                  <li key={pid} className="compact-list-item">
                    <div>
                      <Link to={`/admin/problems/${pid}`} className="item-title-link">
                        {p.title}
                      </Link>
                      <p className="item-sub">{p.category || "General"}</p>
                    </div>
                    <StatusBadge value={p.verificationStatus || "pending"} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent Users */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Users size={18} aria-hidden="true" /> Recently Registered Users
            </h2>
            <Link to="/admin/users" className="inline-link">
              View all
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <EmptyState title="No users found" description="" />
          ) : (
            <ul className="compact-list">
              {recentUsers.map((u) => (
                <li key={u._id || u.id} className="compact-list-item">
                  <div>
                    <p className="item-title">{u.fullname || u.username}</p>
                    <p className="item-sub">{u.email}</p>
                  </div>
                  <StatusBadge value={u.role} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Platform Activity */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Activity size={18} aria-hidden="true" /> Recent Platform Activity
            </h2>
            <Link to="/admin/audit-logs" className="inline-link">
              Audit Logs
            </Link>
          </div>
          {activities.length === 0 ? (
            <EmptyState title="No recent activity" description="" />
          ) : (
            <ul className="compact-list">
              {activities.map((a, i) => (
                <li key={a._id || i} className="compact-list-item">
                  <div>
                    <p className="item-title">{a.action || a.title || "Platform Event"}</p>
                    <p className="item-sub">
                      {a.targetModel ? `${a.targetModel} • ` : ""}
                      {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Notifications */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Bell size={18} aria-hidden="true" /> Recent Notifications
              {unreadCount > 0 ? (
                <span className="badge badge-accent">{unreadCount} unread</span>
              ) : null}
            </h2>
            <Link to="/admin/notifications" className="inline-link">
              View all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState title="No notifications" description="" />
          ) : (
            <ul className="compact-list">
              {notifications.map((n) => (
                <li
                  key={n._id || n.id}
                  className={`compact-list-item ${n.isRead ? "" : "is-unread"}`}
                >
                  <div>
                    <p className="item-title">{n.title || n.message}</p>
                  </div>
                  {!n.isRead ? <StatusBadge value="pending" /> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
