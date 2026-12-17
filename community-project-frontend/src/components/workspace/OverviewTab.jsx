import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../api/axios";
import { getTeamMentor } from "../../api/mentors.api";
import { deleteStudentProject, updateStudentProject } from "../../api/projects.api";
import { ProfileCard } from "../ProfileCard";
import { StatusBadge } from "../StatusBadge";

export function OverviewTab({ project, onRefresh }) {
  const navigate = useNavigate();
  const projectId = project._id || project.id;

  const [editing, setEditing] = useState(false);
  const [projectName, setProjectName] = useState(project.projectName || "");
  const [projectDescription, setProjectDescription] = useState(project.projectDescription || "");
  const [objective, setObjective] = useState(project.objective || "");
  const [expectedSolution, setExpectedSolution] = useState(project.expectedSolution || "");
  const [technologiesText, setTechnologiesText] = useState(
    Array.isArray(project.technologies) ? project.technologies.join(", ") : ""
  );
  const [estimatedDuration, setEstimatedDuration] = useState(project.estimatedDuration || "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const problem = typeof project.problemId === "object" ? project.problemId : project.problem;
  const team = typeof project.teamId === "object" ? project.teamId : project.team;
  const teamId =
    team?._id || team?.id || (typeof project.teamId === "string" ? project.teamId : "");
  const members = Array.isArray(team?.teamMembers)
    ? team.teamMembers
    : Array.isArray(team?.members)
      ? team.members
      : [];
  const leaderId = String(
    (typeof team?.leader === "object" ? team.leader?._id || team.leader?.id : team?.leader) || ""
  );

  const [mentorInfo, setMentorInfo] = useState({ status: "none", mentor: null });

  useEffect(() => {
    if (!teamId) return;
    let active = true;
    getTeamMentor(teamId)
      .then((res) => {
        if (!active) return;
        setMentorInfo({
          status: res?.data?.status || "none",
          mentor: res?.data?.mentor || null,
        });
      })
      .catch(() => {
        if (active) setMentorInfo({ status: "none", mentor: null });
      });
    return () => {
      active = false;
    };
  }, [teamId]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateStudentProject(projectId, {
        projectName: projectName.trim(),
        projectDescription: projectDescription.trim(),
        objective: objective.trim(),
        expectedSolution: expectedSolution.trim(),
        technologies: technologiesText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        estimatedDuration: estimatedDuration.trim(),
      });
      setFeedback({ type: "success", message: "Project updated." });
      setEditing(false);
      onRefresh();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update project.") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this project? Only team leaders can delete projects.")) {
      return;
    }
    try {
      await deleteStudentProject(projectId);
      navigate("/student/projects");
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not delete project.") });
    }
  };

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <div className="card-header-row">
          <h2>Project Overview</h2>
          <div className="actions-row">
            <button type="button" onClick={() => setEditing((v) => !v)} className="btn-secondary">
              {editing ? "Cancel" : "Edit Project"}
            </button>
            <button type="button" onClick={handleDelete} className="btn-ghost">
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="auth-form">
            <div className="form-group">
              <label htmlFor="ov-name">Project Name</label>
              <input
                id="ov-name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="ov-desc">Description</label>
              <textarea
                id="ov-desc"
                rows={2}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="ov-obj">Objective</label>
              <textarea
                id="ov-obj"
                rows={2}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="ov-sol">Expected Solution</label>
              <textarea
                id="ov-sol"
                rows={2}
                value={expectedSolution}
                onChange={(e) => setExpectedSolution(e.target.value)}
              />
            </div>
            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="ov-tech">Technologies (comma-separated)</label>
                <input
                  id="ov-tech"
                  value={technologiesText}
                  onChange={(e) => setTechnologiesText(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="ov-dur">Estimated Duration</label>
                <input
                  id="ov-dur"
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        ) : (
          <div className="stack-sm">
            <div className="details-facts">
              <div className="fact-box">
                <span className="fact-label">Lifecycle Stage</span>
                <span className="fact-value">
                  <StatusBadge value={project.status || "draft"} />
                </span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Progress</span>
                <span className="fact-value">
                  {typeof project.percentComplete === "number"
                    ? `${project.percentComplete}%`
                    : "Not reported"}
                </span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Estimated Duration</span>
                <span className="fact-value">{project.estimatedDuration || "—"}</span>
              </div>
            </div>

            {project.projectDescription ? (
              <div>
                <strong>Description:</strong>
                <p className="details-body">{project.projectDescription}</p>
              </div>
            ) : null}
            <div>
              <strong>Objective:</strong>
              <p className="details-body">{project.objective || "—"}</p>
            </div>
            <div>
              <strong>Expected Solution:</strong>
              <p className="details-body">{project.expectedSolution || "—"}</p>
            </div>
            {Array.isArray(project.technologies) && project.technologies.length > 0 ? (
              <div className="tech-list">
                {project.technologies.map((tech) => (
                  <span key={tech} className="tech-chip">
                    {tech}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="portal-two-col">
        <div className="card">
          <h3>Associated Problem</h3>
          {problem ? (
            <div>
              <p className="item-title">{problem.title || problem._id}</p>
              {problem._id ? (
                <Link to={`/student/problems/${problem._id}`} className="inline-link">
                  View Problem Details
                </Link>
              ) : null}
            </div>
          ) : (
            <p className="muted-note">No problem details linked.</p>
          )}
        </div>

        <div className="card">
          <h3>Team ({team?.name || "Assigned Team"})</h3>
          {members.length > 0 ? (
            <ul className="compact-list">
              {members.map((m, i) => {
                const u = m.user || m;
                const uid = u._id || u.id;
                const isLeader = Boolean(leaderId && uid && String(uid) === leaderId);
                return (
                  <li key={uid || i} className="compact-list-item">
                    {uid ? (
                      <Link
                        to={`/student/students/${uid}`}
                        state={{ from: `/student/projects/${projectId}`, fromLabel: "Back to Project Workspace" }}
                        className="item-title-link"
                      >
                        {u.fullname || u.username || "Member"}
                      </Link>
                    ) : (
                      <span>{u.fullname || u.username || "Member"}</span>
                    )}
                    {isLeader ? (
                      <span className="badge badge-accent">Leader</span>
                    ) : m.role ? (
                      <StatusBadge value={m.role} />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted-note">View team details in the Team tab.</p>
          )}
        </div>
      </div>

      <div className="card card-accent-violet">
        <div className="card-header-row">
          <h3>Assigned Faculty Mentor</h3>
          <Link to="/student/mentorship" className="inline-link">
            Mentorship
          </Link>
        </div>
        {mentorInfo.mentor ? (
          <ProfileCard
            variant="mentor"
            name={
              mentorInfo.mentor.user?.fullname ||
              mentorInfo.mentor.user?.username ||
              "Faculty Mentor"
            }
            subtitle={[
              mentorInfo.mentor.designation,
              mentorInfo.mentor.department,
              mentorInfo.mentor.institution,
            ]
              .filter(Boolean)
              .join(" • ")}
            bio={mentorInfo.mentor.bio}
            photo={mentorInfo.mentor.profilePhoto}
            to={
              mentorInfo.mentor._id
                ? `/student/faculty/${mentorInfo.mentor._id}`
                : undefined
            }
            linkState={{
              from: `/student/projects/${projectId}`,
              fromLabel: "Back to Project Workspace",
            }}
            badges={[
              {
                label:
                  mentorInfo.status === "accepted"
                    ? "Assigned Mentor"
                    : "Pending Acceptance",
                tone: mentorInfo.status === "accepted" ? "success" : "warning",
              },
            ]}
            chips={
              Array.isArray(mentorInfo.mentor.mentorshipAreas) &&
              mentorInfo.mentor.mentorshipAreas.length > 0
                ? mentorInfo.mentor.mentorshipAreas
                : mentorInfo.mentor.expertise || []
            }
            actions={
              mentorInfo.mentor._id ? (
                <Link
                  to={`/student/faculty/${mentorInfo.mentor._id}`}
                  state={{
                    from: `/student/projects/${projectId}`,
                    fromLabel: "Back to Project Workspace",
                  }}
                  className="btn-secondary-link"
                >
                  View Profile
                </Link>
              ) : null
            }
          />
        ) : (
          <p className="muted-note">
            No mentor assigned yet.{" "}
            <Link to="/student/faculty" className="inline-link">
              Find a Faculty Mentor
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
