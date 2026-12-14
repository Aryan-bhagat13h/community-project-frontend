import { useCallback, useEffect, useState } from "react";
import { Bell, FileText, PlusCircle, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { listNotifications } from "../api/notifications.api";
import { listReporterProblems } from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function ReporterDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [problems, setProblems] = useState([]);
  const [listUnavailable, setListUnavailable] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [trackId, setTrackId] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [probRes, notifRes] = await Promise.allSettled([
        listReporterProblems(),
        listNotifications({ limit: 5 }),
      ]);

      if (probRes.status === "fulfilled") {
        const raw = probRes.value?.data;
        const list = Array.isArray(raw) ? raw : raw?.problems || [];
        setProblems(list);
        setListUnavailable(false);
      } else {
        setProblems([]);
        setListUnavailable(true);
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
    return <LoadingState message="Loading your reporter dashboard..." />;
  }

  const pendingCount = problems.filter(
    (p) => (p.verificationStatus || "pending") === "pending"
  ).length;
  const verifiedCount = problems.filter(
    (p) => p.verificationStatus === "verified"
  ).length;
  const rejectedCount = problems.filter(
    (p) => p.verificationStatus === "rejected" || p.isRejected
  ).length;
  const inProgressCount = problems.filter(
    (p) =>
      p.isAdopted ||
      ["adopted", "in_progress", "proposal_submitted", "prototype_submitted"].includes(
        String(p.status || "").toLowerCase()
      )
  ).length;

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (trackId.trim()) {
      navigate(`/reporter/problems/${trackId.trim()}`);
    }
  };

  return (
    <div className="portal-page">
      <div className="reporter-hero-grid">
        <div className="studio-hero" style={{ alignItems: "flex-start", flexDirection: "column" }}>
          <div>
            <span className="editorial-index editorial-index-dark">01 // COMMUNITY IMPACT DESK</span>
            <h1 className="portal-title">
              Welcome, {user?.fullname || user?.username}
            </h1>
            <p className="portal-subtitle">
              Submit civic challenges, upload evidence, and track solution progress.
            </p>
          </div>
          <div className="portal-header-actions">
            <Link to="/reporter/problems/create" className="btn-primary-link">
              <PlusCircle size={16} aria-hidden="true" />
              Submit a New Problem
            </Link>
            <Link to="/reporter/problems" className="btn-secondary-link">
              <FileText size={16} aria-hidden="true" />
              My Submissions
            </Link>
          </div>
        </div>

        {/* Quick Track by Problem ID */}
        <section className="card card-accent-amber" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <span className="editorial-index">DIRECT LOOKUP</span>
            <h2 style={{ marginTop: 0 }}>Track Problem Status</h2>
            <p className="muted-note" style={{ marginBottom: "1rem" }}>
              Jump straight to any submitted challenge using its Problem ID.
            </p>
          </div>
          <form onSubmit={handleTrackSubmit} className="toolbar-row" style={{ marginBottom: 0 }}>
            <input
              type="text"
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              placeholder="Enter a Problem ID to track its lifecycle..."
              className="search-bar-input"
              aria-label="Problem ID"
            />
            <button type="submit" className="btn-secondary">
              <Search size={15} aria-hidden="true" /> Track Status
            </button>
          </form>
        </section>
      </div>

      {/* Submission Telemetry */}
      <div className="telemetry-strip">
        <div className="telemetry-cell">
          <span className="telemetry-val">{listUnavailable ? "—" : problems.length}</span>
          <span className="telemetry-lbl">Total Submitted</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{listUnavailable ? "—" : pendingCount}</span>
          <span className="telemetry-lbl">Pending Verification</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{listUnavailable ? "—" : verifiedCount}</span>
          <span className="telemetry-lbl">Verified Problems</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">
            {listUnavailable ? "—" : inProgressCount}
          </span>
          <span className="telemetry-lbl">Being Addressed ({listUnavailable ? "—" : rejectedCount} Rejected)</span>
        </div>
      </div>

      <div className="portal-two-col">
        {/* Recently Submitted Problems */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <FileText size={18} aria-hidden="true" /> Recent Submissions
            </h2>
            <Link to="/reporter/problems" className="inline-link">
              View all
            </Link>
          </div>

          {listUnavailable ? (
            <EmptyState
              title="Submission listing unavailable"
              description="The documented API does not include a reporter submission list endpoint. Use Track Problem Status above or submit a new problem."
              action={
                <Link to="/reporter/problems/create" className="btn-primary-link">
                  Submit a Problem
                </Link>
              }
            />
          ) : problems.length === 0 ? (
            <EmptyState
              title="No problems submitted yet"
              description="Report a real-world challenge in your community to get started."
              action={
                <Link to="/reporter/problems/create" className="btn-primary-link">
                  Submit a New Problem
                </Link>
              }
            />
          ) : (
            <ul className="compact-list">
              {problems.slice(0, 5).map((p) => {
                const pid = p._id || p.id;
                return (
                  <li key={pid} className="compact-list-item">
                    <div>
                      <Link to={`/reporter/problems/${pid}`} className="item-title-link">
                        {p.title}
                      </Link>
                      <p className="item-sub">
                        {p.category || "General"} •{" "}
                        {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ""}
                      </p>
                    </div>
                    <div className="badge-row">
                      {p.verificationStatus ? (
                        <StatusBadge value={p.verificationStatus} />
                      ) : null}
                      {p.status ? <StatusBadge value={p.status} /> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent Notifications */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Bell size={18} aria-hidden="true" /> Recent Notifications
              {unreadCount > 0 ? (
                <span className="badge badge-accent">{unreadCount} unread</span>
              ) : null}
            </h2>
            <Link to="/reporter/notifications" className="inline-link">
              View all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Verification updates and project milestones will appear here."
            />
          ) : (
            <ul className="compact-list">
              {notifications.map((n) => (
                <li
                  key={n._id || n.id}
                  className={`compact-list-item ${n.isRead ? "" : "is-unread"}`}
                >
                  <div>
                    <p className="item-title">{n.title || n.message}</p>
                    {n.title && n.message ? (
                      <p className="item-sub">{n.message}</p>
                    ) : null}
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
