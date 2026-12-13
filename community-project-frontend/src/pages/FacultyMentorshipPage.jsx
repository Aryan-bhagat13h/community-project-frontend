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

  const handleEndMentorship = async () => {
    if (!window.confirm("End your current team mentorship? The team will be notified.")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await endCurrentMentorship();
      setFeedback({ type: "success", message: "Mentorship ended." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to end mentorship.") });
    } finally {
      setBusy(false);
    }
  };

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
          {/* Active Mentorship */}
          <section className="card">
            <div className="card-header-row">
              <h2>Active Mentorship</h2>
              {mentorship?.team ? <StatusBadge value="verified" /> : null}
            </div>
            {mentorship?.team ? (
              <div className="stack-sm">
                <p>
                  <strong>Team:</strong> {mentorship.team.name}
                </p>
                {mentorship.mentoredSince ? (
                  <p className="muted-note">
                    Mentoring since {new Date(mentorship.mentoredSince).toLocaleDateString()}
                  </p>
                ) : null}
                <div className="actions-row">
                  <Link to="/faculty/students" className="btn-secondary-link">
                    View Students
                  </Link>
                  <Link to="/faculty/projects" className="btn-secondary-link">
                    View Projects
                  </Link>
                  <button
                    type="button"
                    onClick={handleEndMentorship}
                    disabled={busy}
                    className="btn-ghost"
                  >
                    <Trash2 size={15} aria-hidden="true" /> End Mentorship
                  </button>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No active mentorship"
                description="You are not currently mentoring a team."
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
