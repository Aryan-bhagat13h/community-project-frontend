import { AlertCircle, Inbox, Loader2, Lock } from "lucide-react";
import { Link } from "react-router-dom";

export function LoadingState({ message = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <Loader2 className="state-icon spin" size={24} aria-hidden="true" />
      <p className="state-text">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = "Nothing found",
  description = "Try adjusting your search or filter criteria.",
  action,
}) {
  return (
    <div className="state-box">
      <Inbox className="state-icon" size={28} aria-hidden="true" />
      <h3 className="state-title">{title}</h3>
      <p className="state-text">{description}</p>
      {action ? <div className="state-action">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message = "An unexpected error occurred.",
  onRetry,
}) {
  return (
    <div className="state-box state-box-error" role="alert">
      <AlertCircle className="state-icon" size={28} aria-hidden="true" />
      <h3 className="state-title">{title}</h3>
      <p className="state-text">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-secondary">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function AuthRequiredState({
  title = "Sign in to access live records",
  description,
  isAuthenticated = false,
}) {
  return (
    <div className="state-box state-box-auth">
      <Lock className="state-icon" size={26} aria-hidden="true" />
      <h3 className="state-title">{title}</h3>
      <p className="state-text">{description}</p>
      {!isAuthenticated ? (
        <div className="actions-row">
          <Link to="/login" className="btn-primary-link">
            Login
          </Link>
          <Link to="/register" className="btn-secondary-link">
            Create Account
          </Link>
        </div>
      ) : null}
    </div>
  );
}
