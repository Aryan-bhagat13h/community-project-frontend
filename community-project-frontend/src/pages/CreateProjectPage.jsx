import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { browseStudentProblems } from "../api/problems.api";
import { createStudentProject } from "../api/projects.api";
import { listMyTeams } from "../api/teams.api";

export function CreateProjectPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [problems, setProblems] = useState([]);

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [objective, setObjective] = useState("");
  const [expectedSolution, setExpectedSolution] = useState("");
  const [technologiesText, setTechnologiesText] = useState("");
  const [estimatedDuration, setEstimatedDuration] = useState("");
  const [problemId, setProblemId] = useState(searchParams.get("problemId") || "");
  const [teamId, setTeamId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.allSettled([
      listMyTeams(),
      browseStudentProblems({ limit: 50, adopted: "true" }),
    ]).then(([teamsRes, probsRes]) => {
        if (teamsRes.status === "fulfilled") {
          const tList = Array.isArray(teamsRes.value?.data)
            ? teamsRes.value.data
            : teamsRes.value?.data?.teams || [];
          setTeams(tList);
          if (tList.length > 0) {
            setTeamId((prev) => prev || tList[0]._id || tList[0].id);
          }
        }
        if (probsRes.status === "fulfilled") {
          setProblems(probsRes.value?.data?.problems || []);
        }
      }
    );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const technologies = technologiesText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (
      !projectName.trim() ||
      !objective.trim() ||
      !expectedSolution.trim() ||
      technologies.length === 0 ||
      !problemId.trim() ||
      !teamId.trim()
    ) {
      setError(
        "Please fill in all required fields: Project Name, Objective, Expected Solution, Technologies, Problem, and Team."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await createStudentProject({
        projectName: projectName.trim(),
        ...(projectDescription.trim()
          ? { projectDescription: projectDescription.trim() }
          : {}),
        objective: objective.trim(),
        expectedSolution: expectedSolution.trim(),
        technologies,
        ...(estimatedDuration.trim()
          ? { estimatedDuration: estimatedDuration.trim() }
          : {}),
        problemId: problemId.trim(),
        teamId: teamId.trim(),
      });
      const created = res?.data?.project || res?.data;
      const newId = created?._id || created?.id;
      navigate(newId ? `/student/projects/${newId}` : "/student/projects");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create project."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="portal-page">
      <Link to="/student/projects" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Projects
      </Link>

      <div className="card">
        <h1>Create Project</h1>
        <p className="subtitle">
          Launch a new project for an adopted problem with one of your teams.
        </p>

        {error ? <div className="alert alert-error">{error}</div> : null}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="cp-name">Project Name *</label>
            <input
              id="cp-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Smart Water Quality Monitor"
              required
            />
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="cp-team">Team *</label>
              {teams.length > 0 ? (
                <select
                  id="cp-team"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="filter-select"
                  required
                >
                  <option value="">Select a team</option>
                  {teams.map((t) => {
                    const tid = t._id || t.id;
                    return (
                      <option key={tid} value={tid}>
                        {t.name}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input
                  id="cp-team"
                  type="text"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  placeholder="Enter Team ID (or create a team first)"
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="cp-problem">Adopted Problem *</label>
              {problems.length > 0 ? (
                <select
                  id="cp-problem"
                  value={problemId}
                  onChange={(e) => setProblemId(e.target.value)}
                  className="filter-select"
                  required
                >
                  <option value="">Select a problem</option>
                  {problemId && !problems.some((p) => (p._id || p.id) === problemId) ? (
                    <option value={problemId}>Selected Problem ({problemId})</option>
                  ) : null}
                  {problems.map((p) => {
                    const pid = p._id || p.id;
                    return (
                      <option key={pid} value={pid}>
                        {p.title}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input
                  id="cp-problem"
                  type="text"
                  value={problemId}
                  onChange={(e) => setProblemId(e.target.value)}
                  placeholder="Enter Problem ID"
                  required
                />
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="cp-desc">Project Description</label>
            <textarea
              id="cp-desc"
              rows={2}
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Brief summary of the project..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="cp-obj">Objective *</label>
            <textarea
              id="cp-obj"
              rows={2}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="What core goal does this project achieve?"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="cp-sol">Expected Solution *</label>
            <textarea
              id="cp-sol"
              rows={2}
              value={expectedSolution}
              onChange={(e) => setExpectedSolution(e.target.value)}
              placeholder="Describe the proposed solution..."
              required
            />
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="cp-tech">Technologies (comma-separated) *</label>
              <input
                id="cp-tech"
                type="text"
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                placeholder="React, Node.js, ESP32, MongoDB"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="cp-dur">Estimated Duration</label>
              <input
                id="cp-dur"
                type="text"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="e.g. 8 weeks"
              />
            </div>
          </div>

          <div className="actions-row">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Creating..." : "Create Project"}
            </button>
            <Link to="/student/team" className="btn-secondary-link">
              Manage Teams
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
