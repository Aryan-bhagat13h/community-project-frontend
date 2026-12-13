import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  acceptJoinRequest,
  listMyTeams,
  listTeamJoinRequests,
  rejectJoinRequest,
} from "../api/teams.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function TeamRequestsPage() {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id;

  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    listMyTeams()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.teams || [];
        setTeams(list);
        if (list.length > 0) {
          const ledTeam = list.find((t) => {
            const lid =
              typeof t.leader === "object"
                ? t.leader?._id || t.leader?.id
                : t.leader || t.leaderId?._id || t.leaderId;
            return currentUserId && lid === currentUserId;
          });
          const defaultTeam = ledTeam || list[0];
          setSelectedTeamId((prev) => prev || defaultTeam._id || defaultTeam.id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, "Failed to load teams."));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  useEffect(() => {
    if (!selectedTeamId) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return listTeamJoinRequests(selectedTeamId);
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : res?.data?.requests || [];
        setRequests(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Could not load join requests (leader access required)."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTeamId, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleDecision = async (requestId, accept) => {
    setFeedback({ type: "", message: "" });
    try {
      if (accept) {
        await acceptJoinRequest(selectedTeamId, requestId);
        setFeedback({ type: "success", message: "Join request accepted." });
      } else {
        await rejectJoinRequest(selectedTeamId, requestId);
        setFeedback({ type: "success", message: "Join request rejected." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Action failed.") });
    }
  };

  return (
    <div className="portal-page">
      <Link to="/student/team" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Teams
      </Link>

      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Team Join Requests</h1>
          <p className="portal-subtitle">
            Review incoming join requests for teams you lead.
          </p>
        </div>
        {teams.length > 0 ? (
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="filter-select"
            aria-label="Select team"
          >
            {teams.map((t) => {
              const tid = t._id || t.id;
              return (
                <option key={tid} value={tid}>
                  {t.name}
                </option>
              );
            })}
          </select>
        ) : null}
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
        <LoadingState message="Loading join requests..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No pending join requests"
          description="Incoming join requests for the selected team will appear here."
        />
      ) : (
        <div className="card">
          <ul className="compact-list">
            {requests.map((req) => {
              const rid = req._id || req.id;
              const requester =
                req.user ||
                req.userId ||
                req.requester ||
                req.student ||
                req.applicant ||
                {};
              const status = req.status || "pending";
              return (
                <li key={rid} className="compact-list-item">
                  <div>
                    <div className="badge-row">
                      <StatusBadge value={status} />
                    </div>
                    <p className="item-title">
                      {requester.fullname || requester.username || requester.email || "Applicant"}
                    </p>
                    {req.message ? <p className="item-sub">{req.message}</p> : null}
                  </div>
                  {status === "pending" ? (
                    <div className="actions-row" style={{ marginTop: 0 }}>
                      <button
                        type="button"
                        onClick={() => handleDecision(rid, true)}
                        className="btn-primary"
                      >
                        <Check size={14} aria-hidden="true" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(rid, false)}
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
        </div>
      )}
    </div>
  );
}
