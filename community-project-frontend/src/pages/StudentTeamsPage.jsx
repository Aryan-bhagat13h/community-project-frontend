import { useCallback, useEffect, useState } from "react";
import { Check, Plus, Trash2, UserPlus, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { listMyProjects } from "../api/projects.api";
import {
  acceptJoinRequest,
  addTeamMembers,
  createTeam,
  listMyTeams,
  listTeamJoinRequests,
  rejectJoinRequest,
  removeTeamMember,
  requestJoinTeam,
} from "../api/teams.api";
import { ProfileCard } from "../components/ProfileCard";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function StudentTeamsPage() {
  const { id: routeTeamId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUserId = String(user?._id || user?.id || "");

  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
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
  const [addingMember, setAddingMember] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return Promise.allSettled([listMyTeams(), listMyProjects()]);
      })
      .then(([teamsRes, projRes]) => {
        if (!active) return;
        if (teamsRes.status === "fulfilled") {
          const raw = teamsRes.value?.data;
          const list = Array.isArray(raw) ? raw : raw?.teams || [];
          setTeams(list);
        } else {
          setError(getApiErrorMessage(teamsRes.reason, "Failed to load teams."));
        }
        if (projRes.status === "fulfilled") {
          const rawP = projRes.value?.data;
          setProjects(Array.isArray(rawP) ? rawP : rawP?.projects || []);
        }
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
  const selectedLeaderId = String(
    (typeof selectedTeam?.leader === "object"
      ? selectedTeam.leader?._id || selectedTeam.leader?.id
      : selectedTeam?.leader) || ""
  );
  const isLeaderOfSelected = Boolean(currentUserId && selectedLeaderId && currentUserId === selectedLeaderId);

  useEffect(() => {
    if (!selectedId || !isLeaderOfSelected) {
      setJoinRequests([]);
      return;
    }
    let active = true;
    listTeamJoinRequests(selectedId)
      .then((res) => {
        if (!active) return;
        const raw = res?.data;
        setJoinRequests(Array.isArray(raw) ? raw : raw?.requests || []);
      })
      .catch(() => {
        if (active) setJoinRequests([]);
      });
    return () => {
      active = false;
    };
  }, [selectedId, isLeaderOfSelected, reloadTick]);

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
    if (!selectedId) return;
    const raw = memberUserId.trim();
    if (!raw) {
      setFeedback({
        type: "error",
        message: "Enter a student's User ID, username, or email to add.",
      });
      return;
    }
    setAddingMember(true);
    setFeedback({ type: "", message: "" });
    try {
      await addTeamMembers(selectedId, [raw]);
      setMemberUserId("");
      setFeedback({ type: "success", message: "Member added to team." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to add member.") });
    } finally {
      setAddingMember(false);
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

  const handleRespondJoinRequest = async (requestId, accept) => {
    if (!selectedId) return;
    setFeedback({ type: "", message: "" });
    try {
      if (accept) {
        await acceptJoinRequest(selectedId, requestId);
        setFeedback({ type: "success", message: "Join request accepted." });
      } else {
        await rejectJoinRequest(selectedId, requestId);
        setFeedback({ type: "success", message: "Join request rejected." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to process join request.") });
    }
  };

  const teamProjects = projects.filter((p) => {
    const pTeamId =
      typeof p.team === "object"
        ? p.team?._id || p.team?.id
        : typeof p.teamId === "object"
          ? p.teamId?._id || p.teamId?.id
          : p.team || p.teamId;
    return selectedId && String(pTeamId) === String(selectedId);
  });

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
              <div className="card-header-row">
                <div>
                  <h3>{selectedTeam.name}</h3>
                  {selectedTeam.description ? (
                    <p className="muted-note">{selectedTeam.description}</p>
                  ) : null}
                </div>
                <span className="badge badge-neutral">
                  {members.length} / {selectedTeam.maxMembers || 5} members
                </span>
              </div>

              {leader ? (
                <p style={{ marginBottom: "0.75rem" }}>
                  <strong>Team Leader:</strong>{" "}
                  <Link
                    to={`/student/students/${leader._id || leader.id}`}
                    state={{ from: `/student/team/${selectedId}`, fromLabel: "Back to My Team" }}
                    className="inline-link"
                  >
                    {leader.fullname || leader.username}
                  </Link>
                </p>
              ) : null}

              {teamProjects.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem", marginBottom: "1rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.45rem" }}>
                    <strong>Associated Projects</strong>
                  </p>
                  <div className="badge-row">
                    {teamProjects.map((proj) => {
                      const pid = proj._id || proj.id;
                      return (
                        <Link key={pid} to={`/student/projects/${pid}`} className="btn-secondary-link">
                          {proj.projectName || proj.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {isLeaderOfSelected ? (
                <form
                  onSubmit={handleAddMember}
                  className="toolbar-row"
                  style={{ alignItems: "center", marginBottom: "0.9rem" }}
                >
                  <input
                    type="text"
                    value={memberUserId}
                    onChange={(e) => setMemberUserId(e.target.value)}
                    placeholder="Add member by User ID, @username, or email..."
                    className="search-bar-input"
                    style={{ flex: 1, minWidth: "200px", paddingLeft: "0.85rem", paddingRight: "0.85rem" }}
                    disabled={addingMember}
                  />
                  <button type="submit" className="btn-secondary" disabled={addingMember}>
                    <UserPlus size={15} aria-hidden="true" />{" "}
                    {addingMember ? "Adding..." : "Add"}
                  </button>
                </form>
              ) : null}

              <div className="stack-sm">
                {members.map((m, idx) => {
                  const u = m.user || m.userId || m;
                  const mid =
                    u?._id || u?.id || (typeof u === "string" ? u : m._id);
                  const displayName =
                    typeof u === "object"
                      ? u.fullname || u.username || u.email || mid
                      : mid;
                  const isMemberLeader = Boolean(mid && selectedLeaderId && String(mid) === selectedLeaderId);
                  const badges = [
                    ...(isMemberLeader ? [{ label: "Team Leader", tone: "accent" }] : []),
                    ...(!isMemberLeader ? [{ label: m.role || "Member", tone: "neutral" }] : []),
                  ];
                  return (
                    <ProfileCard
                      key={mid || idx}
                      name={displayName || "Member"}
                      subtitle={
                        typeof u === "object"
                          ? [u.username ? `@${u.username}` : "", u.email].filter(Boolean).join(" • ")
                          : ""
                      }
                      bio={u?.bio || m.bio}
                      photo={u?.profilePhoto || m.profilePhoto}
                      to={mid ? `/student/students/${mid}` : undefined}
                      linkState={{ from: `/student/team/${selectedId}`, fromLabel: "Back to My Team" }}
                      badges={badges}
                      chips={u?.skills || m.skills || []}
                      actions={
                        isLeaderOfSelected && mid && !isMemberLeader ? (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(mid)}
                            className="btn-ghost"
                            title="Remove member"
                          >
                            <Trash2 size={15} />
                          </button>
                        ) : null
                      }
                    />
                  );
                })}
              </div>

              {isLeaderOfSelected && joinRequests.length > 0 ? (
                <div className="details-section" style={{ marginTop: "1.25rem", paddingTop: "1rem" }}>
                  <h4 style={{ margin: "0 0 0.65rem" }}>
                    Pending Join Requests ({joinRequests.length})
                  </h4>
                  <ul className="compact-list">
                    {joinRequests.map((req) => {
                      const rid = req._id || req.id;
                      const reqUser = req.user || {};
                      const ruid = reqUser._id || reqUser.id;
                      return (
                        <li key={rid} className="compact-list-item">
                          <div>
                            {ruid ? (
                              <Link
                                to={`/student/students/${ruid}`}
                                state={{ from: `/student/team/${selectedId}`, fromLabel: "Back to My Team" }}
                                className="item-title-link"
                              >
                                {reqUser.fullname || reqUser.username || "Student"}
                              </Link>
                            ) : (
                              <p className="item-title">{reqUser.fullname || reqUser.username || "Student"}</p>
                            )}
                            {req.message ? <p className="item-sub">{req.message}</p> : null}
                          </div>
                          <div className="actions-row" style={{ marginTop: 0 }}>
                            <button
                              type="button"
                              onClick={() => handleRespondJoinRequest(rid, true)}
                              className="btn-primary"
                            >
                              <Check size={14} /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespondJoinRequest(rid, false)}
                              className="btn-secondary"
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
