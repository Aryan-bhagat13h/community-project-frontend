import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Cpu, Layers, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { getStudentProjectById } from "../api/projects.api";
import { StatusBadge } from "../components/StatusBadge";
import {
  AuthRequiredState,
  ErrorState,
  LoadingState,
} from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function ProjectDetailsPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const isStudent = user?.role === "student";

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isStudent || !id) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return getStudentProjectById(id);
      })
      .then((res) => {
        if (!active) return;
        const data = res?.data?.project || res?.data || null;
        setProject(data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load project details."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isStudent, id, reloadTick]);

  const fetchProject = useCallback(() => setReloadTick((t) => t + 1), []);

  const title = project?.projectName || project?.title || "Project Details";
  const description = project?.projectDescription || project?.description;
  const technologies = Array.isArray(project?.technologies) ? project.technologies : [];
  const associatedProblem =
    typeof project?.problemId === "object" ? project.problemId : project?.problem;
  const team = typeof project?.teamId === "object" ? project.teamId : project?.team;
  const progress =
    typeof project?.percentComplete === "number"
      ? project.percentComplete
      : typeof project?.progress === "number"
        ? project.progress
        : null;

  return (
    <div className="page-section">
      <div className="container details-container">
        <Link to="/projects" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Explore Projects
        </Link>

        {!isStudent ? (
          <AuthRequiredState
            title="Student access required for project details"
            description="In the SolveSphere backend API, project details (GET /students/projects/:projectId) are restricted to authenticated student accounts. No unauthenticated public project endpoint is available."
            isAuthenticated={isAuthenticated}
          />
        ) : loading ? (
          <LoadingState message="Loading project details..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchProject} />
        ) : project ? (
          <article className="details-card">
            <div className="badge-row">
              {project.status ? (
                <StatusBadge value={project.status} labelPrefix="Stage" />
              ) : null}
              {progress !== null ? (
                <span className="progress-pill">{progress}% complete</span>
              ) : null}
            </div>

            <h1 className="details-title">{title}</h1>

            {description ? (
              <div className="details-section">
                <h2>Overview</h2>
                <p className="details-body">{description}</p>
              </div>
            ) : null}

            {project.objective ? (
              <div className="details-section">
                <h2>Objective</h2>
                <p className="details-body">{project.objective}</p>
              </div>
            ) : null}

            {project.expectedSolution ? (
              <div className="details-section">
                <h2>Expected Solution</h2>
                <p className="details-body">{project.expectedSolution}</p>
              </div>
            ) : null}

            {associatedProblem ? (
              <div className="details-section">
                <h2>
                  <Layers size={16} aria-hidden="true" /> Associated Problem
                </h2>
                <p className="details-body">
                  {associatedProblem.title || associatedProblem._id}
                </p>
                {associatedProblem._id ? (
                  <Link to={`/problems/${associatedProblem._id}`} className="inline-link">
                    View Problem Details
                  </Link>
                ) : null}
              </div>
            ) : null}

            {team ? (
              <div className="details-section">
                <h2>
                  <Users size={16} aria-hidden="true" /> Team
                </h2>
                <p className="details-body">{team.name || "Assigned Team"}</p>
              </div>
            ) : null}

            {technologies.length > 0 ? (
              <div className="details-section">
                <h2>
                  <Cpu size={16} aria-hidden="true" /> Technologies Used
                </h2>
                <div className="tech-list">
                  {technologies.map((tech) => (
                    <span key={tech} className="tech-chip">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </article>
        ) : null}
      </div>
    </div>
  );
}
