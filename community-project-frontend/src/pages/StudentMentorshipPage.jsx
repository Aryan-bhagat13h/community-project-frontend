import { useCallback, useEffect, useState } from "react";
import { Trash2, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  cancelMentorRequest,
  getTeamMentor,
  removeTeamMentor,
} from "../api/mentors.api";
import { listMyTeams } from "../api/teams.api";
import { ProfileCard } from "../components/ProfileCard";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function StudentMentorshipPage() {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [mentorData, setMentorData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    listMyTeams()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.teams || [];
        setTeams(list);
        if (list.length > 0) {
          setSelectedTeamId((prev) => prev || list[0]._id || list[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, "Failed to load teams."));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedTeamId) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return getTeamMentor(selectedTeamId);
      })
      .then((res) => {
        if (active) setMentorData(res?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 404) {
          setMentorData(null);
        } else {
          setError(getApiErrorMessage(err, "Failed to load mentorship status."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTeamId, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const mentor = mentorData?.mentor || null;
  const status = mentorData?.status;
  const facultyId = mentor?._id || mentor?.id;

  const handleCancelRequest = async () => {
    if (!selectedTeamId || !facultyId) return;
    try {
      await cancelMentorRequest(selectedTeamId, facultyId);
      setFeedback({ type: "success", message: "Mentor request cancelled." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to cancel request.") });
    }
  };

  const handleRemoveMentor = async () => {
    if (!selectedTeamId || !window.confirm("Remove the current mentor from this team?")) return;
    try {
      await removeTeamMentor(selectedTeamId);
      setFeedback({ type: "success", message: "Mentor removed from team." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to remove mentor.") });
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Mentorship</h1>
          <p className="portal-subtitle">
            Track your team&apos;s faculty mentor and pending mentorship requests.
          </p>
        </div>
        <div className="portal-header-actions">
          {teams.length > 0 ? (
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="filter-select"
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
          <Link to="/student/faculty" className="btn-primary-link">
            Find Faculty
          </Link>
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

      {teams.length === 0 ? (
        <EmptyState
          title="No team found"
          description="Create or join a team first to request a faculty mentor."
          action={
            <Link to="/student/team" className="btn-primary-link">
              Go to My Teams
            </Link>
          }
        />
      ) : loading ? (
        <LoadingState message="Loading mentorship status..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !mentor ? (
        <EmptyState
          title="No mentor assigned or requested"
          description="Browse available faculty mentors and send a mentorship request for your team."
          action={
            <Link to="/student/faculty" className="btn-primary-link">
              Find Faculty Mentors
            </Link>
          }
        />
      ) : (
        <div className="card card-accent-violet">
          <ProfileCard
            variant="mentor"
            name={mentor.user?.fullname || mentor.fullname || "Assigned Faculty Mentor"}
            subtitle={[mentor.designation, mentor.department, mentor.institution]
              .filter(Boolean)
              .join(" • ")}
            bio={mentor.bio}
            photo={mentor.profilePhoto}
            to={facultyId ? `/student/faculty/${facultyId}` : undefined}
            linkState={{ from: "/student/mentorship", fromLabel: "Back to Mentorship" }}
            badges={status ? [status] : []}
            chips={
              Array.isArray(mentor.mentorshipAreas) && mentor.mentorshipAreas.length > 0
                ? mentor.mentorshipAreas
                : mentor.expertise || []
            }
            actions={
              <div className="actions-row" style={{ marginTop: 0 }}>
                {facultyId ? (
                  <Link
                    to={`/student/faculty/${facultyId}`}
                    state={{ from: "/student/mentorship", fromLabel: "Back to Mentorship" }}
                    className="btn-secondary-link"
                  >
                    View Profile
                  </Link>
                ) : null}
                {status === "pending" && facultyId ? (
                  <button type="button" onClick={handleCancelRequest} className="btn-secondary">
                    <XCircle size={15} aria-hidden="true" /> Cancel Request
                  </button>
                ) : (
                  <button type="button" onClick={handleRemoveMentor} className="btn-ghost">
                    <Trash2 size={15} aria-hidden="true" /> Remove Mentor
                  </button>
                )}
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}
