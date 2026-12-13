import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  addTeamMembers,
  createTeam,
  listMyTeams,
  removeTeamMember,
  requestJoinTeam,
} from "../api/teams.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function StudentTeamsPage() {
  const { id: routeTeamId } = useParams();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDesc, setNewTeamDesc] = useState("");
  const [newTeamMax, setNewTeamMax] = useState("");
  const [creating, setCreating] = useState(false);

  const [joinTeamId, setJoinTeamId] = useState("");
  const [joinMsg, setJoinMsg] = useState("");
  const [memberUserId, setMemberUserId] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return listMyTeams();
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.teams || [];
        setTeams(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load teams."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const selectedTeam =
    teams.find((t) => (t._id || t.id) === routeTeamId) || teams[0] || null;
  const selectedId = selectedTeam?._id || selectedTeam?.id;

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setCreating(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await createTeam({
        name: newTeamName.trim(),
        ...(newTeamDesc.trim() ? { description: newTeamDesc.trim() } : {}),
        ...(newTeamMax ? { maxMembers: Number(newTeamMax) } : {}),
      });
      const created = res?.data?.team || res?.data;
      setNewTeamName("");
      setNewTeamDesc("");
      setNewTeamMax("");
      setFeedback({ type: "success", message: "Team created!" });
      reload();
      if (created?._id || created?.id) {
        navigate(`/student/team/${created._id || created.id}`);
      }
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to create team.") });
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRequest = async (e) => {
    e.preventDefault();
    if (!joinTeamId.trim()) return;
    setFeedback({ type: "", message: "" });
    try {
      await requestJoinTeam(joinTeamId.trim(), joinMsg.trim() || undefined);
      setJoinTeamId("");
      setJoinMsg("");
      setFeedback({ type: "success", message: "Join request sent to team leader." });
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to send join request.") });
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedId || !memberUserId.trim()) return;
    setFeedback({ type: "", message: "" });
    try {
      await addTeamMembers(selectedId, [memberUserId.trim()]);
      setMemberUserId("");
      setFeedback({ type: "success", message: "Member added to team." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to add member.") });
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!selectedId || !window.confirm("Remove this member from the team?")) return;
    setFeedback({ type: "", message: "" });
    try {
      await removeTeamMember(selectedId, memberId);
      setFeedback({ type: "success", message: "Member removed." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to remove member.") });
    }
  };

  const members = Array.isArray(selectedTeam?.teamMembers)
    ? selectedTeam.teamMembers
    : Array.isArray(selectedTeam?.members)
      ? selectedTeam.members
      : [];
  const leader =
    typeof selectedTeam?.leader === "object"
      ? selectedTeam.leader
      : typeof selectedTeam?.leaderId === "object"
        ? selectedTeam.leaderId
        : members.find((m) => (m?._id || m?.id) === selectedTeam?.leader) || null;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">My Teams</h1>
          <p className="portal-subtitle">
            Create teams, manage members, and coordinate join requests.
          </p>
        </div>
        <div className="portal-header-actions">
          <Link to="/student/students" className="btn-secondary-link">
            <UserPlus size={15} aria-hidden="true" /> Find Students
          </Link>
          <Link to="/student/team/requests" className="btn-secondary-link">
            Team Join Requests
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

      <div className="portal-two-col">
        {/* Create Team */}
        <section className="card">
          <h2>Create a Team</h2>
          <form onSubmit={handleCreateTeam} className="auth-form">
            <div className="form-group">
              <label htmlFor="tm-name">Team Name *</label>
              <input
                id="tm-name"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="e.g. Civic Builders"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="tm-desc">Description</label>
              <input
                id="tm-desc"
                value={newTeamDesc}
                onChange={(e) => setNewTeamDesc(e.target.value)}
                placeholder="Optional focus area"
              />
            </div>
            <div className="form-group">
              <label htmlFor="tm-max">Max Members (2–8)</label>
              <input
                id="tm-max"
                type="number"
                min={2}
                max={8}
                value={newTeamMax}
                onChange={(e) => setNewTeamMax(e.target.value)}
                placeholder="e.g. 5"
              />
            </div>
            <button type="submit" disabled={creating} className="btn-primary">
              <Plus size={15} aria-hidden="true" />
              {creating ? "Creating..." : "Create Team"}
            </button>
          </form>
        </section>

        {/* Request to Join */}
        <section className="card">
          <h2>Request to Join a Team</h2>
          <form onSubmit={handleJoinRequest} className="auth-form">
            <div className="form-group">
              <label htmlFor="join-tid">Team ID *</label>
              <input
                id="join-tid"
                value={joinTeamId}
                onChange={(e) => setJoinTeamId(e.target.value)}
                placeholder="Paste Team ID"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="join-msg">Message</label>
              <input
                id="join-msg"
                value={joinMsg}
                onChange={(e) => setJoinMsg(e.target.value)}
                placeholder="Introduce yourself to the team leader..."
              />
            </div>
            <button type="submit" className="btn-secondary">
              Send Join Request
            </button>
          </form>
        </section>
      </div>

      {loading ? (
        <LoadingState message="Loading your teams..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : teams.length === 0 ? (
        <EmptyState
          title="You are not in any team yet"
          description="Create a new team above or request to join an existing team."
        />
      ) : (
        <div className="portal-two-col">
          <section className="card">
            <h3>Your Teams</h3>
            <ul className="compact-list">
              {teams.map((t) => {
                const tid = t._id || t.id;
                const active = tid === selectedId;
                return (
                  <li
                    key={tid}
                    className={`compact-list-item ${active ? "is-unread" : ""}`}
                  >
                    <div>
                      <Link to={`/student/team/${tid}`} className="item-title-link">
                        {t.name}
                      </Link>
                      <p className="item-sub">ID: <code>{tid}</code></p>
                    </div>
                    <span className="badge badge-neutral">
                      {Array.isArray(t.teamMembers || t.members)
                        ? (t.teamMembers || t.members).length
                        : 1}{" "}
                      member(s)
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {selectedTeam ? (
            <section className="card">
              <h3>{selectedTeam.name} — Members</h3>
              {selectedTeam.description ? (
                <p className="muted-note">{selectedTeam.description}</p>
              ) : null}
              {leader ? (
                <p>
                  <strong>Leader:</strong> {leader.fullname || leader.username}
                </p>
              ) : null}

              <form onSubmit={handleAddMember} className="toolbar-row">
                <input
                  type="text"
                  value={memberUserId}
                  onChange={(e) => setMemberUserId(e.target.value)}
                  placeholder="Add member by User ID..."
                  className="search-bar-input"
                />
                <button type="submit" className="btn-secondary">
                  <UserPlus size={15} aria-hidden="true" /> Add
                </button>
              </form>

              <ul className="compact-list">
                {members.map((m, idx) => {
                  const u = m.user || m.userId || m;
                  const mid =
                    u?._id || u?.id || (typeof u === "string" ? u : m._id);
                  const displayName =
                    typeof u === "object"
                      ? u.fullname || u.username || u.email || mid
                      : mid;
                  return (
                    <li key={mid || idx} className="compact-list-item">
                      <div>
                        <p className="item-title">{displayName || "Member"}</p>
                        {m.role ? <StatusBadge value={m.role} /> : null}
                      </div>
                      {mid ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(mid)}
                          className="btn-ghost"
                          title="Remove member"
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
