import { ArrowUpRight, MapPin, Tag } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";

export function ProblemCard({ problem }) {
  const id = problem?._id || problem?.id;
  const title = problem?.title || "Untitled Problem";
  const description = problem?.description || "";
  const category = problem?.category;
  const location = problem?.locationType || problem?.location;
  const severity = problem?.severity;
  const status = problem?.status;
  const verificationStatus = problem?.verificationStatus;

  return (
    <article className="entity-card">
      <div className="entity-card-top">
        <div className="badge-row">
          {verificationStatus ? <StatusBadge value={verificationStatus} /> : null}
          {status ? <StatusBadge value={status} /> : null}
          {severity ? <StatusBadge value={severity} labelPrefix="Severity" /> : null}
        </div>
      </div>

      <h3 className="entity-card-title">
        <Link to={`/problems/${id}`} className="entity-card-link">
          {title}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </h3>

      {description ? (
        <p className="entity-card-desc">
          {description.length > 140 ? `${description.slice(0, 140)}...` : description}
        </p>
      ) : null}

      <div className="entity-card-meta">
        {category ? (
          <span className="meta-item">
            <Tag size={14} aria-hidden="true" />
            {category}
          </span>
        ) : null}
        {location ? (
          <span className="meta-item">
            <MapPin size={14} aria-hidden="true" />
            {location}
          </span>
        ) : null}
      </div>
    </article>
  );
}
