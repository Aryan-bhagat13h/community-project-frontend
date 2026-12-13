import { ArrowUpRight, Cpu, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";

export function ProjectCard({ project }) {
  const id = project?._id || project?.id;
  const title = project?.projectName || project?.title || "Untitled Project";
  const description = project?.projectDescription || project?.objective || project?.description || "";
  const status = project?.status;
  const technologies = Array.isArray(project?.technologies) ? project.technologies : [];
  const associatedProblem =
    typeof project?.problemId === "object"
      ? project.problemId?.title
      : project?.problem?.title;
  const progress =
    typeof project?.percentComplete === "number"
      ? project.percentComplete
      : typeof project?.progress === "number"
        ? project.progress
        : null;

  return (
    <article className="entity-card">
      <div className="entity-card-top">
        <div className="badge-row">
          {status ? <StatusBadge value={status} /> : null}
        </div>
        {progress !== null ? <span className="progress-pill">{progress}% complete</span> : null}
      </div>

      <h3 className="entity-card-title">
        <Link to={`/projects/${id}`} className="entity-card-link">
          {title}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </h3>

      {description ? (
        <p className="entity-card-desc">
          {description.length > 140 ? `${description.slice(0, 140)}...` : description}
        </p>
      ) : null}

      {associatedProblem ? (
        <p className="entity-card-sub">
          <Layers size={14} aria-hidden="true" />
          <span>Problem: {associatedProblem}</span>
        </p>
      ) : null}

      {technologies.length > 0 ? (
        <div className="tech-list">
          <Cpu size={14} aria-hidden="true" />
          {technologies.slice(0, 4).map((tech) => (
            <span key={tech} className="tech-chip">
              {tech}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
