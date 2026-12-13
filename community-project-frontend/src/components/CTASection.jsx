import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function CTASection({
  title,
  description,
  primaryAction,
  secondaryAction,
}) {
  return (
    <section className="cta-banner">
      <div className="cta-content">
        <h2 className="cta-title">{title}</h2>
        <p className="cta-description">{description}</p>
        <div className="cta-actions">
          {primaryAction ? (
            <Link to={primaryAction.to} className="btn-primary-link">
              {primaryAction.label}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
          {secondaryAction ? (
            <Link to={secondaryAction.to} className="btn-secondary-link">
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
