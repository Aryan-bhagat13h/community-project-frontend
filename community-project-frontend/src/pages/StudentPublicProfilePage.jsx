import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, UserCheck, UserPlus } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { getStudentDirectoryProfile } from "../api/students.api";
import { addTeamMembers, listMyTeams, requestJoinTeam } from "../api/teams.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function StudentPublicProfilePage() {
  const { id: studentUserId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id;

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/student/students");
    }
  };

  const [student, setStudent] = useState(null);
  const [myTeams, setMyTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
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
          getStudentDirectoryProfile(studentUserId),
          listMyTeams(),
        ]);
      })
      .then(([profRes, teamsRes]) => {
        if (!active) return;
        if (profRes.status === "fulfilled") {
          setStudent(profRes.value?.data || null);
        } else {
          setError(getApiErrorMessage(profRes.reason, "Failed to load student profile."));
        }
        if (teamsRes.status === "fulfilled") {
          const list = Array.isArray(teamsRes.value?.data)
            ? teamsRes.value.data
            : teamsRes.value?.data?.teams || [];
          setMyTeams(list);
          if (list.length > 0) {
            setSelectedTeamId((prev) => prev || list[0]._id || list[0].id);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentUserId, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const myTeamIds = new Set(myTeams.map((t) => String(t._id || t.id)));
  const selectedTeam = myTeams.find((t) => String(t._id || t.id) === String(selectedTeamId)) || null;
  const selectedTeamMemberIds = new Set(
    (selectedTeam?.teamMembers || selectedTeam?.members || []).map((m) =>
      String(typeof m === "object" ? m._id || m.id : m)
    )
  );
  const alreadyInSelected = student && selectedTeamMemberIds.has(String(student._id));

  const handleInvite = async () => {
    if (!selectedTeamId || !student) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await addTeamMembers(selectedTeamId, [student._id]);
      setFeedback({
        type: "success",
        message: `${student.fullname || student.username} added to ${selectedTeam?.name || "your team"}!`,
      });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to invite student.") });
    } finally {
      setBusy(false);
    }
  };

  const handleRequestJoin = async (targetTeam) => {
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await requestJoinTeam(
        targetTeam._id,
        `Hi! ${user?.fullname || user?.username || "A student"} would like to join ${targetTeam.name}.`
      );
      setFeedback({ type: "success", message: `Join request sent to ${targetTeam.name}!` });
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to send join request.") });
    } finally {
      setBusy(false);
    }
  };

  const sp = student?.studentProfile;
  const skills = Array.isArray(sp?.skills) ? sp.skills : [];
  const interests = Array.isArray(sp?.interests) ? sp.interests : [];
  const researchInterests = Array.isArray(sp?.researchInterests) ? sp.researchInterests : [];
  const preferredDomains = Array.isArray(sp?.preferredDomains) ? sp.preferredDomains : [];
  const teams = Array.isArray(student?.teams) ? student.teams : [];

  return (
    <div className="portal-page">
      <button type="button" onClick={handleBack} className="back-link btn-link-reset">
        <ArrowLeft size={16} aria-hidden="true" />
        {location.state?.fromLabel || "Back"}
      </button>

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
        <LoadingState message="Loading student profile..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : student ? (
        <div className="stack-md">
          <section className="card">
            <div className="card-header-row">
              <div className="profile-hero-row">
                <div className="profile-avatar-xl" aria-hidden="true">
                  {student.profilePhoto ? (
                    <img src={student.profilePhoto} alt="" className="profile-avatar-img" />
                  ) : (
                    <span>{(student.fullname || student.username || "S").charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <h1 className="portal-title">{student.fullname || student.username}</h1>
                  <p className="portal-subtitle">
                    @{student.username} • {student.email} • ID: <code>{student._id}</code>
                  </p>
                </div>
              </div>
              {myTeams.length > 0 && String(student._id) !== String(currentUserId) ? (
                <div className="actions-row" style={{ marginTop: 0 }}>
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="filter-select"
                    aria-label="Select team"
                  >
                    {myTeams.map((t) => {
                      const tid = t._id || t.id;
                      return (
                        <option key={tid} value={tid}>
                          {t.name}
                        </option>
                      );
                    })}
                  </select>
                  {alreadyInSelected ? (
                    <button type="button" disabled className="btn-secondary">
                      <UserCheck size={15} aria-hidden="true" /> Already in Team
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleInvite}
                      className="btn-primary"
                    >
                      <UserPlus size={15} aria-hidden="true" /> Invite to Team
                    </button>
                  )}
                </div>
              ) : null}
            </div>

            {student.bio ? <p className="details-body">{student.bio}</p> : null}

            <div className="details-facts" style={{ marginTop: "1rem" }}>
              <div className="fact-box">
                <span className="fact-label">College</span>
                <span className="fact-value">{sp?.college || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Department</span>
                <span className="fact-value">{sp?.department || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Degree</span>
                <span className="fact-value">{sp?.degree || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Student ID</span>
                <span className="fact-value">{sp?.studentId || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Year / Semester</span>
                <span className="fact-value">
                  {sp?.currentYear ? `Year ${sp.currentYear}` : "—"}
                  {sp?.currentSemester ? ` / Sem ${sp.currentSemester}` : ""}
                </span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Graduation Year</span>
                <span className="fact-value">{sp?.graduationYear || "—"}</span>
              </div>
            </div>

            {sp?.github || sp?.linkedin || sp?.portfolio ? (
              <div className="actions-row" style={{ marginTop: "1rem" }}>
                {sp.github ? (
                  <a href={sp.github} target="_blank" rel="noreferrer" className="btn-secondary-link">
                    GitHub <ExternalLink size={14} />
                  </a>
                ) : null}
                {sp.linkedin ? (
                  <a href={sp.linkedin} target="_blank" rel="noreferrer" className="btn-secondary-link">
                    LinkedIn <ExternalLink size={14} />
                  </a>
                ) : null}
                {sp.portfolio ? (
                  <a href={sp.portfolio} target="_blank" rel="noreferrer" className="btn-secondary-link">
                    Portfolio <ExternalLink size={14} />
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>

          <div className="portal-two-col">
            <section className="card">
              <h2>Skills &amp; Interests</h2>
              {skills.length > 0 ? (
                <div className="details-section">
                  <h3>Skills</h3>
                  <div className="tech-list">
                    {skills.map((s, idx) => (
                      <span key={s._id || s.name || idx} className="tech-chip">
                        {s.name}
                        {s.level ? ` (${s.level})` : ""}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="muted-note">No skills listed.</p>
              )}

              {interests.length > 0 ? (
                <div className="details-section">
                  <h3>Interests</h3>
                  <div className="tech-list">
                    {interests.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}

              {researchInterests.length > 0 ? (
                <div className="details-section">
                  <h3>Research Interests</h3>
                  <div className="tech-list">
                    {researchInterests.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}

              {preferredDomains.length > 0 ? (
                <div className="details-section">
                  <h3>Preferred Domains</h3>
                  <div className="tech-list">
                    {preferredDomains.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="card">
              <h2>Teams ({teams.length})</h2>
              {teams.length === 0 ? (
                <p className="muted-note">This student is not in any team yet.</p>
              ) : (
                <ul className="compact-list">
                  {teams.map((t) => {
                    const isMine = myTeamIds.has(String(t._id));
                    const isFull = t.maxMembers && t.memberCount >= t.maxMembers;
                    return (
                      <li key={t._id} className="compact-list-item">
                        <div>
                          <div className="badge-row">
                            {t.isLeader ? <StatusBadge value="leader" /> : null}
                            <span className="tech-chip">
                              {t.memberCount}/{t.maxMembers} members
                            </span>
                          </div>
                          <p className="item-title">{t.name}</p>
                          {t.description ? <p className="item-sub">{t.description}</p> : null}
                        </div>
                        {!isMine && !isFull ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRequestJoin(t)}
                            className="btn-secondary"
                          >
                            Request to Join
                          </button>
                        ) : isMine ? (
                          <span className="tech-chip">Your Team</span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
