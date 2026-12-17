import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, Send } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { getMentorProfile, requestMentor } from "../api/mentors.api";
import { listMyTeams } from "../api/teams.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";

export function FacultyPublicProfilePage() {
  const { id: facultyId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [faculty, setFaculty] = useState(null);
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(location.state?.teamId || "");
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
        return Promise.allSettled([getMentorProfile(facultyId), listMyTeams()]);
      })
      .then(([profRes, teamsRes]) => {
        if (!active) return;
        if (profRes.status === "fulfilled") {
          setFaculty(profRes.value?.data || null);
        } else {
          setError(getApiErrorMessage(profRes.reason, "Failed to load faculty profile."));
        }
        if (teamsRes.status === "fulfilled") {
          const list = Array.isArray(teamsRes.value?.data)
            ? teamsRes.value.data
            : teamsRes.value?.data?.teams || [];
          setTeams(list);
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
  }, [facultyId, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/student/faculty");
    }
  };

  const handleRequestMentor = async () => {
    if (!selectedTeamId || !faculty) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await requestMentor(selectedTeamId, faculty._id || facultyId);
      setFeedback({ type: "success", message: "Mentorship request sent!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not send request.") });
    } finally {
      setBusy(false);
    }
  };

  const u = faculty?.user || {};
  const displayName = u.fullname || u.username || "Faculty Mentor";
  const initial = displayName.charAt(0).toUpperCase();
  const expertise = Array.isArray(faculty?.expertise) ? faculty.expertise : [];
  const mentorshipAreas = Array.isArray(faculty?.mentorshipAreas) ? faculty.mentorshipAreas : [];
  const researchInterests = Array.isArray(faculty?.researchInterests)
    ? faculty.researchInterests
    : [];
  const subjects = Array.isArray(faculty?.subjects) ? faculty.subjects : [];
  const qualifications = Array.isArray(faculty?.qualifications) ? faculty.qualifications : [];

  return (
    <div className="portal-page">
      <button type="button" onClick={handleBack} className="back-link btn-link-reset">
        <ArrowLeft size={16} aria-hidden="true" />
        Back
      </button>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
          {Array.isArray(faculty.mentoredTeams) && faculty.mentoredTeams.length > 0 ? (
            <section className="card">
              <h3>Currently Mentored Teams ({faculty.mentoredTeams.length})</h3>
              <ul className="compact-list">
                {faculty.mentoredTeams.map((t) => (
                  <li key={t._id} className="compact-list-item">
                    <div>
                      <p className="item-title">{t.name}</p>
                      {t.description ? <p className="item-sub">{t.description}</p> : null}
                    </div>
                    <span className="badge badge-neutral">
                      Max {t.maxMembers || 5} members
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Loading faculty profile..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : faculty ? (
        <div className="stack-md">
          <section className="card card-accent-violet">
            <div className="profile-hero-row">
              <div className="profile-avatar-xl is-mentor" aria-hidden="true">
                {faculty.profilePhoto ? (
                  <img src={faculty.profilePhoto} alt="" className="profile-avatar-img" />
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <div className="profile-hero-info">
                <div className="badge-row">
                  <StatusBadge
                    value={faculty.isAvailableForMentoring ? "verified" : "on_hold"}
                    labelPrefix="Mentoring"
                  />
                  {faculty.verificationStatus ? (
                    <StatusBadge value={faculty.verificationStatus} />
                  ) : null}
                </div>
                <h1 className="portal-title" style={{ marginTop: "0.35rem" }}>
                  {displayName}
                </h1>
                <p className="portal-subtitle">
                  {[faculty.designation, faculty.department, faculty.institution]
                    .filter(Boolean)
                    .join(" • ") || "Faculty Mentor"}
                  {u.username ? ` • @${u.username}` : ""}
                </p>
              </div>
              {teams.length > 0 && faculty.isAvailableForMentoring ? (
                <div className="actions-row" style={{ marginTop: 0 }}>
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
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRequestMentor}
                    className="btn-primary"
                  >
                    <Send size={15} aria-hidden="true" /> Request Mentorship
                  </button>
                </div>
              ) : null}
            </div>

            {faculty.bio ? (
              <p className="details-body" style={{ marginTop: "1rem" }}>
                {faculty.bio}
              </p>
            ) : null}

            <div className="details-facts" style={{ marginTop: "1.25rem" }}>
              <div className="fact-box">
                <span className="fact-label">Institution</span>
                <span className="fact-value">{faculty.institution || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Department</span>
                <span className="fact-value">{faculty.department || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Experience</span>
                <span className="fact-value">
                  {typeof faculty.experience === "number" ? `${faculty.experience} yrs` : "—"}
                </span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Availability</span>
                <span className="fact-value">{faculty.availability || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Mentorship Workload</span>
                <span className="fact-value">
                  {faculty.activeTeamCount ?? 0} / {faculty.maxTeams ?? 5} teams
                </span>
              </div>
            </div>

            {(faculty.linkedin || faculty.profileUrl) ? (
              <div className="actions-row" style={{ marginTop: "1rem" }}>
                {faculty.linkedin ? (
                  <a
                    href={faculty.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-link"
                  >
                    LinkedIn <ExternalLink size={14} />
                  </a>
                ) : null}
                {faculty.profileUrl ? (
                  <a
                    href={faculty.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-link"
                  >
                    Faculty Webpage <ExternalLink size={14} />
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>

          <div className="portal-two-col">
            <section className="card">
              <h3>Expertise &amp; Mentorship Areas</h3>
              {expertise.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.4rem" }}>Expertise</p>
                  <div className="tech-list">
                    {expertise.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {mentorshipAreas.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.4rem" }}>Mentorship Areas</p>
                  <div className="tech-list">
                    {mentorshipAreas.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {expertise.length === 0 && mentorshipAreas.length === 0 ? (
                <p className="muted-note">No expertise or mentorship areas listed.</p>
              ) : null}
            </section>

            <section className="card">
              <h3>Academic Background</h3>
              {qualifications.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.4rem" }}>Qualifications</p>
                  <div className="tech-list">
                    {qualifications.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {researchInterests.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.4rem" }}>Research Interests</p>
                  <div className="tech-list">
                    {researchInterests.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {subjects.length > 0 ? (
                <div className="details-section" style={{ marginTop: "0.75rem", paddingTop: "0.75rem" }}>
                  <p className="item-sub" style={{ marginBottom: "0.4rem" }}>Subjects Taught</p>
                  <div className="tech-list">
                    {subjects.map((item) => (
                      <span key={item} className="tech-chip">{item}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {qualifications.length === 0 &&
              researchInterests.length === 0 &&
              subjects.length === 0 ? (
                <p className="muted-note">No additional academic details listed.</p>
              ) : null}
            </section>
          </div>
          {Array.isArray(faculty.mentoredTeams) && faculty.mentoredTeams.length > 0 ? (
            <section className="card">
              <h3>Currently Mentored Teams ({faculty.mentoredTeams.length})</h3>
              <ul className="compact-list">
                {faculty.mentoredTeams.map((t) => (
                  <li key={t._id} className="compact-list-item">
                    <div>
                      <p className="item-title">{t.name}</p>
                      {t.description ? <p className="item-sub">{t.description}</p> : null}
                    </div>
                    <span className="badge badge-neutral">
                      Max {t.maxMembers || 5} members
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
