import { useCallback, useEffect, useState } from "react";
import { UserCheck, UserPlus, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { discoverStudents } from "../api/students.api";
import { addTeamMembers, listMyTeams, requestJoinTeam } from "../api/teams.api";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function FindStudentsPage() {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id;

  const [myTeams, setMyTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    listMyTeams()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.teams || [];
        setMyTeams(list);
        if (list.length > 0) {
          setSelectedTeamId((prev) => prev || list[0]._id || list[0].id);
        }
      })
      .catch(() => {
        setMyTeams([]);
      });
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        setLoading(true);
        setError("");
      }
      discoverStudents({
        page,
        limit: 12,
        ...(search.trim() ? { search: search.trim() } : {}),
      })
        .then((res) => {
          if (!active) return;
          setStudents(res?.data?.students || []);
          setPagination(res?.data?.pagination || null);
        })
        .catch((err) => {
          if (active) setError(getApiErrorMessage(err, "Failed to load students."));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search.trim() ? 300 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const myTeamIds = new Set(myTeams.map((t) => String(t._id || t.id)));
  const selectedTeam = myTeams.find((t) => String(t._id || t.id) === String(selectedTeamId)) || null;
  const selectedTeamMemberIds = new Set(
    (selectedTeam?.teamMembers || selectedTeam?.members || []).map((m) =>
      String(typeof m === "object" ? m._id || m.id : m)
    )
  );

  const handleInviteToTeam = async (student) => {
    if (!selectedTeamId) {
      setFeedback({ type: "error", message: "Create or select a team first to invite students." });
      return;
    }
    setBusyId(student._id);
    setFeedback({ type: "", message: "" });
    try {
      await addTeamMembers(selectedTeamId, [student._id]);
      setFeedback({
        type: "success",
        message: `${student.fullname || student.username} added to ${selectedTeam?.name || "your team"}!`,
      });
      const teamsRes = await listMyTeams();
      const list = Array.isArray(teamsRes?.data) ? teamsRes.data : teamsRes?.data?.teams || [];
      setMyTeams(list);
      reload();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Could not add student to team."),
      });
    } finally {
      setBusyId("");
    }
  };

  const handleRequestJoin = async (targetTeam) => {
    setBusyId(targetTeam._id);
    setFeedback({ type: "", message: "" });
    try {
      await requestJoinTeam(
        targetTeam._id,
        `Hi! ${user?.fullname || user?.username || "A student"} would like to join ${targetTeam.name}.`
      );
      setFeedback({
        type: "success",
        message: `Join request sent to ${targetTeam.name}!`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Could not send join request."),
      });
    } finally {
      setBusyId("");
    }
  };

  const totalPages = pagination?.totalPages || 1;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Find Students</h1>
          <p className="portal-subtitle">
            Browse students, view their profiles, invite them to your team, or request to join theirs.
          </p>
        </div>
        {myTeams.length > 0 ? (
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="filter-select"
            aria-label="Select team for invitations"
          >
            {myTeams.map((t) => {
              const tid = t._id || t.id;
              return (
                <option key={tid} value={tid}>
                  Invite to: {t.name}
                </option>
              );
            })}
          </select>
        ) : (
          <Link to="/student/team" className="btn-secondary-link">
            <Users size={15} aria-hidden="true" /> Create a Team
          </Link>
        )}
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

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search by name, username, college, department, or skill..."
        />
      </div>

      {loading ? (
        <LoadingState message="Loading students..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : students.length === 0 ? (
        <EmptyState
          title="No students found"
          description="No students matched your search criteria."
        />
      ) : (
        <>
          <div className="three-col-grid">
            {students.map((student) => {
              const sp = student.studentProfile;
              const skills = Array.isArray(sp?.skills) ? sp.skills : [];
              const studentTeams = Array.isArray(student.teams) ? student.teams : [];
              const joinableTeam = studentTeams.find(
                (t) =>
                  !myTeamIds.has(String(t._id)) &&
                  (!t.maxMembers || t.memberCount < t.maxMembers)
              );
              const alreadyInSelected = selectedTeamMemberIds.has(String(student._id));

              return (
                <article key={student._id} className="entity-card">
                  <div className="badge-row">
                    {sp?.degree ? <StatusBadge value={sp.degree} /> : null}
                    {studentTeams.length > 0 ? (
                      <span className="tech-chip">
                        Team: {studentTeams[0].name}
                      </span>
                    ) : (
                      <span className="tech-chip">No Team</span>
                    )}
                  </div>

                  <h3 className="entity-card-title">
                    <Link
                      to={`/student/students/${student._id}`}
                      className="entity-card-link"
                    >
                      {student.fullname || student.username}
                    </Link>
                  </h3>
                  <p className="entity-card-sub">
                    @{student.username} • ID: <code>{student._id}</code>
                  </p>
                  <p className="entity-card-desc">
                    {[
                      sp?.department,
                      sp?.college,
                      sp?.currentYear ? `Year ${sp.currentYear}` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "Student profile not completed yet"}
                  </p>

                  {skills.length > 0 ? (
                    <div className="tech-list">
                      {skills.slice(0, 4).map((s, idx) => (
                        <span key={s._id || s.name || idx} className="tech-chip">
                          {s.name}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="actions-row">
                    <Link
                      to={`/student/students/${student._id}`}
                      className="btn-secondary-link"
                    >
                      Profile
                    </Link>

                    {selectedTeamId && String(student._id) !== String(currentUserId) ? (
                      alreadyInSelected ? (
                        <button type="button" disabled className="btn-secondary">
                          <UserCheck size={14} aria-hidden="true" /> In Team
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === student._id}
                          onClick={() => handleInviteToTeam(student)}
                          className="btn-primary"
                        >
                          <UserPlus size={14} aria-hidden="true" /> Invite
                        </button>
                      )
                    ) : null}

                    {joinableTeam ? (
                      <button
                        type="button"
                        disabled={busyId === joinableTeam._id}
                        onClick={() => handleRequestJoin(joinableTeam)}
                        className="btn-secondary"
                      >
                        Request Join
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
