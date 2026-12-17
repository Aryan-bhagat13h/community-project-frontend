import { useCallback, useEffect, useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  acceptFacultyMentorshipRequest,
  endCurrentMentorship,
  getCurrentMentorship,
  listFacultyMentorshipRequests,
  rejectFacultyMentorshipRequest,
} from "../api/faculty.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function FacultyMentorshipPage() {
  const [requests, setRequests] = useState([]);
  const [mentorship, setMentorship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return Promise.allSettled([
          listFacultyMentorshipRequests(),
          getCurrentMentorship(),
        ]);
      })
      .then(([reqRes, mentRes]) => {
        if (!active) return;
        if (reqRes.status === "fulfilled") {
          const list = Array.isArray(reqRes.value?.data)
            ? reqRes.value.data
            : reqRes.value?.data?.requests || [];
          setRequests(list);
        }
        if (mentRes.status === "fulfilled") {
          setMentorship(mentRes.value?.data || null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load mentorship data."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleAccept = async (req) => {
    if (!window.confirm("Accept this mentorship request?")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const teamObj = req?.team || req?.teamId;
      const teamId = typeof teamObj === "object" ? teamObj?._id || teamObj?.id : teamObj;
      await acceptFacultyMentorshipRequest({
        ...(req?._id ? { requestId: req._id } : {}),
        ...(teamId ? { teamId } : {}),
      });
      setFeedback({ type: "success", message: "Mentorship request accepted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to accept request.") });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (req) => {
    if (!window.confirm("Reject this mentorship request?")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const teamObj = req?.team || req?.teamId;
      const teamId = typeof teamObj === "object" ? teamObj?._id || teamObj?.id : teamObj;
      await rejectFacultyMentorshipRequest({
        ...(req?._id ? { requestId: req._id } : {}),
        ...(teamId ? { teamId } : {}),
      });
      setFeedback({ type: "success", message: "Mentorship request rejected." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to reject request.") });
    } finally {
      setBusy(false);
    }
  };

  const handleEndMentorship = async (teamId) => {
    if (!window.confirm("End mentorship for this team? The team will be notified.")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await endCurrentMentorship(teamId ? { teamId } : undefined);
      setFeedback({ type: "success", message: "Mentorship ended." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to end mentorship.") });
    } finally {
      setBusy(false);
    }
  };

  const activeTeams = Array.isArray(mentorship?.teams)
    ? mentorship.teams
    : mentorship?.team
      ? [mentorship.team]
      : [];
  const activeCount = mentorship?.activeTeamCount ?? activeTeams.length;
  const maxTeams = mentorship?.maxTeams ?? 5;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Mentorship Management</h1>
          <p className="portal-subtitle">
            Review incoming team mentorship requests and manage your active mentorship.
          </p>
        </div>
      </div>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Loading mentorship requests..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="stack-md">
          {/* Active Mentorships */}
          <section className="card">
            <div className="card-header-row">
              <h2>Active Mentorships ({activeCount} / {maxTeams} teams)</h2>
              <span className={`badge badge-${activeCount < maxTeams ? "success" : "warning"}`}>
                {activeCount < maxTeams ? `${maxTeams - activeCount} slot(s) open` : "At capacity"}
              </span>
            </div>
            {activeTeams.length > 0 ? (
              <div className="stack-sm">
                <ul className="compact-list">
                  {activeTeams.map((teamItem) => {
                    const tid = teamItem._id || teamItem.id;
                    const since = mentorship?.mentoredSinceByTeam?.[tid] || mentorship?.mentoredSince;
                    return (
                      <li key={tid} className="compact-list-item">
                        <div>
                          <p className="item-title">{teamItem.name}</p>
                          <p className="item-sub">
                            {Array.isArray(teamItem.teamMembers) ? teamItem.teamMembers.length : 0} member(s)
                            {since ? ` • Since ${new Date(since).toLocaleDateString()}` : ""}
                          </p>
                        </div>
                        <div className="actions-row" style={{ marginTop: 0 }}>
                          <Link to="/faculty/students" className="btn-secondary-link">
                            Students
                          </Link>
                          <Link to="/faculty/projects" className="btn-secondary-link">
                            Projects
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleEndMentorship(tid)}
                            disabled={busy}
                            className="btn-ghost"
                          >
                            <Trash2 size={15} aria-hidden="true" /> End
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <EmptyState
                title="No active mentorship"
                description="You are not currently mentoring any team."
              />
            )}
          </section>

          {/* Incoming Requests */}
          <section className="card">
            <div className="card-header-row">
              <h2>Incoming Mentorship Requests</h2>
            </div>
            {requests.length === 0 ? (
              <EmptyState
                title="No pending mentorship requests"
                description="New requests from student teams will appear here."
              />
            ) : (
              <ul className="compact-list">
                {requests.map((req, idx) => {
                  const team = req.team || req.teamId || req;
                  const leader =
                    team.leader ||
                    team.leaderId ||
                    req.requestedBy ||
                    req.requestedById ||
                    {};
                  const status = req.status || "pending";
                  return (
                    <li key={req._id || idx} className="compact-list-item">
                      <div>
                        <div className="badge-row">
                          <StatusBadge value={status} />
                        </div>
                        <p className="item-title">{team.name || "Student Team"}</p>
                        {leader.fullname || leader.username ? (
                          <p className="item-sub">
                            Requested by: {leader.fullname || leader.username}
                          </p>
                        ) : null}
                        {req.message ? <p className="item-sub">{req.message}</p> : null}
                      </div>
                      {status === "pending" ? (
                        <div className="actions-row" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            onClick={() => handleAccept(req)}
                            disabled={busy}
                            className="btn-primary"
                          >
                            <Check size={14} aria-hidden="true" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(req)}
                            disabled={busy}
                            className="btn-secondary"
                          >
                            <X size={14} aria-hidden="true" /> Reject
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
