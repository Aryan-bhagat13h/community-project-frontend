import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  ClipboardCheck,
  FolderKanban,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  getCurrentMentorship,
  getPrototypeReviewQueue,
  listAssignedFinalReports,
  listAssignedTestReports,
  listFacultyMentorshipRequests,
  listFacultyProposals,
} from "../api/faculty.api";
import { listNotifications } from "../api/notifications.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";
import { useNotifications } from "../context/notificationContext";

function toArray(val, keys = []) {
  if (Array.isArray(val)) return val;
  for (const k of keys) {
    if (Array.isArray(val?.[k])) return val[k];
  }
  return [];
}

function isPendingReview(status) {
  return ["submitted", "under_review", "resubmitted", "pending"].includes(
    String(status || "").toLowerCase()
  );
}

export function FacultyDashboard() {
  const { user } = useAuth();
  const { setUnreadCount } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [sectionErrors, setSectionErrors] = useState([]);
  const [mentorship, setMentorship] = useState(null);
  const [requests, setRequests] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [protoQueue, setProtoQueue] = useState([]);
  const [testReports, setTestReports] = useState([]);
  const [finalReports, setFinalReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [localUnread, setLocalUnread] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setSectionErrors([]);
    try {
      const [
        mentRes,
        reqRes,
        propRes,
        protoRes,
        testRes,
        finalRes,
        notifRes,
      ] = await Promise.allSettled([
        getCurrentMentorship(),
        listFacultyMentorshipRequests(),
        listFacultyProposals(),
        getPrototypeReviewQueue(),
        listAssignedTestReports(),
        listAssignedFinalReports(),
        listNotifications({ limit: 5 }),
      ]);

      const errors = [];
      const collectErr = (label, res) => {
        const status = res.reason?.response?.status;
        if (res.status === "rejected" && status !== 403 && status !== 404) {
          errors.push(`${label}: ${getApiErrorMessage(res.reason, "Request failed")}`);
        }
      };

      if (mentRes.status === "fulfilled") {
        setMentorship(mentRes.value?.data || null);
      } else {
        collectErr("Mentorship", mentRes);
      }

      if (reqRes.status === "fulfilled") {
        setRequests(toArray(reqRes.value?.data, ["requests", "items", "docs"]));
      } else {
        collectErr("Mentorship Requests", reqRes);
      }

      if (propRes.status === "fulfilled") {
        setProposals(toArray(propRes.value?.data, ["proposals", "items", "docs"]));
      } else {
        collectErr("Proposals", propRes);
      }

      if (protoRes.status === "fulfilled") {
        setProtoQueue(toArray(protoRes.value?.data, ["prototypes", "queue", "items", "docs"]));
      } else {
        collectErr("Prototypes", protoRes);
      }

      if (testRes.status === "fulfilled") {
        setTestReports(toArray(testRes.value?.data, ["testReports", "reports", "items", "docs"]));
      } else {
        collectErr("Test Reports", testRes);
      }

      if (finalRes.status === "fulfilled") {
        setFinalReports(toArray(finalRes.value?.data, ["finalReports", "reports", "items", "docs"]));
      } else {
        collectErr("Final Reports", finalRes);
      }

      if (notifRes.status === "fulfilled") {
        const list = notifRes.value?.data?.notifications || [];
        const count = notifRes.value?.data?.unreadCount ?? 0;
        setNotifications(list);
        setLocalUnread(count);
        setUnreadCount(count);
      }

      setSectionErrors(errors);
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount]);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
  }, [loadDashboard]);

  if (loading) {
    return <LoadingState message="Loading faculty workspace..." />;
  }

  const mentoredTeam = mentorship?.team || mentorship?.teamId || null;
  const teamMemberList = mentoredTeam?.teamMembers || mentoredTeam?.members;
  const assignedStudentsCount = Array.isArray(teamMemberList)
    ? teamMemberList.length
    : 0;
  const mentoredProjects = Array.isArray(mentorship?.projects)
    ? mentorship.projects
    : mentorship?.project
      ? [mentorship.project]
      : [];
  const activeProjectsCount = mentoredProjects.filter(
    (p) => p.status !== "completed"
  ).length;
  const pendingMentorshipRequests = requests.filter(
    (r) => (r.status || "pending") === "pending"
  ).length;
  const pendingProposalsCount = proposals.filter((p) =>
    isPendingReview(p.status)
  ).length;
  const pendingTestCount = testReports.filter((r) =>
    isPendingReview(r.reviewStatus || r.status)
  ).length;
  const pendingFinalCount = finalReports.filter((r) =>
    isPendingReview(r.reviewStatus || r.status)
  ).length;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <span className="editorial-index">01 // ACADEMIC REVIEW LAB</span>
          <h1 className="portal-title">
            Welcome, {user?.fullname || user?.username}
          </h1>
          <p className="portal-subtitle">
            Monitor mentored students, active projects, mentorship requests, and pending reviews.
          </p>
        </div>
        <div className="portal-header-actions">
          <Link to="/faculty/mentorship" className="btn-secondary-link">
            <Sparkles size={16} aria-hidden="true" />
            Mentorship Requests
          </Link>
          <Link to="/faculty/reviews" className="btn-primary-link">
            <ClipboardCheck size={16} aria-hidden="true" />
            Open Review Center
          </Link>
        </div>
      </div>

      {/* Key Metrics */}
      {sectionErrors.length > 0 ? (
        <div className="alert alert-error">
          <strong>Some dashboard sections could not load:</strong>{" "}
          {sectionErrors.join(" • ")}
        </div>
      ) : null}

      <div className="telemetry-strip">
        <div className="telemetry-cell">
          <span className="telemetry-val">{assignedStudentsCount}</span>
          <span className="telemetry-lbl">Assigned Students</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{activeProjectsCount}</span>
          <span className="telemetry-lbl">Mentored Projects</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{pendingMentorshipRequests}</span>
          <span className="telemetry-lbl">Mentorship Requests</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">
            {pendingProposalsCount + protoQueue.length + pendingTestCount + pendingFinalCount}
          </span>
          <span className="telemetry-lbl">Total Pending Reviews</span>
        </div>
      </div>

      {/* Review Queue Matrix */}
      <div className="review-matrix">
        <div className="review-tile">
          <span className="editorial-index" style={{ marginBottom: 0 }}>STAGE 01</span>
          <span className="review-tile-count">{pendingProposalsCount}</span>
          <span className="review-tile-label">Pending Proposal Reviews</span>
        </div>
        <div className="review-tile">
          <span className="editorial-index" style={{ marginBottom: 0 }}>STAGE 02</span>
          <span className="review-tile-count">{protoQueue.length}</span>
          <span className="review-tile-label">Pending Prototype Reviews</span>
        </div>
        <div className="review-tile">
          <span className="editorial-index" style={{ marginBottom: 0 }}>STAGE 03</span>
          <span className="review-tile-count">{pendingTestCount}</span>
          <span className="review-tile-label">Pending Testing Reviews</span>
        </div>
        <div className="review-tile">
          <span className="editorial-index" style={{ marginBottom: 0 }}>STAGE 04</span>
          <span className="review-tile-count">{pendingFinalCount}</span>
          <span className="review-tile-label">Pending Final Report Reviews</span>
        </div>
      </div>

      <div className="workspace-bento">
        {/* Mentored Projects / Recent Activity */}
        <section className="card card-accent-teal">
          <div className="card-header-row">
            <h2>
              <FolderKanban size={18} aria-hidden="true" /> Mentored Projects
            </h2>
            <Link to="/faculty/projects" className="inline-link">
              View all
            </Link>
          </div>
          {mentoredProjects.length === 0 ? (
            <EmptyState
              title="No active mentored projects"
              description="Accept a mentorship request to begin guiding student teams and projects."
              action={
                <Link to="/faculty/mentorship" className="btn-secondary-link">
                  Check Requests
                </Link>
              }
            />
          ) : (
            <ul className="compact-list">
              {mentoredProjects.slice(0, 5).map((proj) => {
                const pid = proj._id || proj.id;
                return (
                  <li key={pid} className="compact-list-item">
                    <div>
                      <Link to={`/faculty/projects/${pid}`} className="item-title-link">
                        {proj.projectName || proj.title}
                      </Link>
                      <p className="item-sub">
                        Updated{" "}
                        {proj.updatedAt
                          ? new Date(proj.updatedAt).toLocaleDateString()
                          : "recently"}
                      </p>
                    </div>
                    <StatusBadge value={proj.status || "draft"} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Mentorship & Notifications */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Bell size={18} aria-hidden="true" /> Recent Notifications
              {localUnread > 0 ? (
                <span className="badge badge-accent">{localUnread} unread</span>
              ) : null}
            </h2>
            <Link to="/faculty/notifications" className="inline-link">
              View all
            </Link>
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Mentorship requests and student submissions will notify you here."
            />
          ) : (
            <ul className="compact-list">
              {notifications.map((n) => {
                const isRead = Boolean(n.isRead ?? n.read);
                return (
                  <li
                    key={n._id || n.id}
                    className={`compact-list-item ${isRead ? "" : "is-unread"}`}
                  >
                    <div>
                      <p className="item-title">{n.title || n.message}</p>
                      {n.title && n.message ? (
                        <p className="item-sub">{n.message}</p>
                      ) : null}
                    </div>
                    {!isRead ? <StatusBadge value="pending" /> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {mentoredTeam ? (
        <section className="card card-glass-dark">
          <div className="card-header-row">
            <h2>
              <Users size={18} aria-hidden="true" /> Current Mentored Team:{" "}
              {mentoredTeam.name}
            </h2>
            <Link to="/faculty/students" className="inline-link">
              View Students
            </Link>
          </div>
          <p className="muted-note">
            Mentoring since{" "}
            {mentorship.mentoredSince
              ? new Date(mentorship.mentoredSince).toLocaleDateString()
              : "active"}
            {" • "}
            {assignedStudentsCount} team member(s)
          </p>
        </section>
      ) : null}
    </div>
  );
}
