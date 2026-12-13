import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bookmark, Calendar, CheckCircle2, MapPin, Tag } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  adoptProblem,
  getProblemById,
  saveProblem,
} from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import {
  AuthRequiredState,
  ErrorState,
  LoadingState,
} from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

export function ProblemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const isStudent = user?.role === "student";

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionStatus, setActionStatus] = useState({ type: "", message: "" });
  const [actionLoading, setActionLoading] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return getProblemById(id);
      })
      .then((res) => {
        if (!active) return;
        const data = res?.data?.problem || res?.data || null;
        setProblem(data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load problem details."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, id, reloadTick]);

  const fetchProblem = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleSave = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: `/problems/${id}` } } });
      return;
    }
    setActionLoading(true);
    setActionStatus({ type: "", message: "" });
    try {
      await saveProblem(id);
      setActionStatus({ type: "success", message: "Problem saved to your list." });
    } catch (err) {
      setActionStatus({
        type: "error",
        message: getApiErrorMessage(err, "Could not save problem."),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAdopt = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: `/problems/${id}` } } });
      return;
    }
    setActionLoading(true);
    setActionStatus({ type: "", message: "" });
    try {
      await adoptProblem(id);
      setActionStatus({
        type: "success",
        message: "Problem adopted! You can now create a project for this challenge.",
      });
      fetchProblem();
    } catch (err) {
      setActionStatus({
        type: "error",
        message: getApiErrorMessage(err, "Could not adopt problem."),
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="page-section">
      <div className="container details-container">
        <Link to="/problems" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Explore Problems
        </Link>

        {!isAuthenticated ? (
          <AuthRequiredState
            title="Sign in to view problem details"
            description="The problem details endpoint (GET /problems/:problemId) requires an authenticated session."
            isAuthenticated={false}
          />
        ) : loading ? (
          <LoadingState message="Loading problem details..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchProblem} />
        ) : problem ? (
          <article className="details-card">
            <div className="badge-row">
              {problem.verificationStatus ? (
                <StatusBadge
                  value={problem.verificationStatus}
                  labelPrefix="Verification"
                />
              ) : null}
              {problem.status ? (
                <StatusBadge value={problem.status} labelPrefix="Status" />
              ) : null}
              {problem.severity ? (
                <StatusBadge value={problem.severity} labelPrefix="Severity" />
              ) : null}
              {problem.urgency ? (
                <StatusBadge value={problem.urgency} labelPrefix="Urgency" />
              ) : null}
            </div>

            <h1 className="details-title">{problem.title}</h1>

            <div className="details-meta-grid">
              {problem.category ? (
                <div className="meta-pill">
                  <Tag size={15} aria-hidden="true" />
                  <span>Category: {problem.category}</span>
                </div>
              ) : null}
              {problem.locationType ? (
                <div className="meta-pill">
                  <MapPin size={15} aria-hidden="true" />
                  <span>Location: {problem.locationType}</span>
                </div>
              ) : null}
              {problem.createdAt ? (
                <div className="meta-pill">
                  <Calendar size={15} aria-hidden="true" />
                  <span>
                    Submitted: {new Date(problem.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="details-section">
              <h2>Description</h2>
              <p className="details-body">{problem.description}</p>
            </div>

            <div className="details-facts">
              {problem.problemType ? (
                <div className="fact-box">
                  <span className="fact-label">Problem Type</span>
                  <span className="fact-value">{problem.problemType}</span>
                </div>
              ) : null}
              {typeof problem.approxNoPeopleAffected !== "undefined" ? (
                <div className="fact-box">
                  <span className="fact-label">Approx. People Affected</span>
                  <span className="fact-value">{problem.approxNoPeopleAffected}</span>
                </div>
              ) : null}
            </div>

            {(problem.problemPhoto || problem.problemVideo) ? (
              <div className="details-section">
                <h2>Supporting Media</h2>
                <div className="media-links">
                  {problem.problemPhoto ? (
                    <a
                      href={problem.problemPhoto}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary-link"
                    >
                      View Problem Photo
                    </a>
                  ) : null}
                  {problem.problemVideo ? (
                    <a
                      href={problem.problemVideo}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary-link"
                    >
                      View Problem Video
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}

            {actionStatus.message ? (
              <div
                className={`alert ${
                  actionStatus.type === "success" ? "alert-success" : "alert-error"
                }`}
              >
                {actionStatus.message}
              </div>
            ) : null}

            <div className="details-actions">
              {isStudent ? (
                <>
                  <button
                    type="button"
                    onClick={handleAdopt}
                    disabled={actionLoading}
                    className="btn-primary"
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    {actionLoading ? "Processing..." : "Adopt Problem"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={actionLoading}
                    className="btn-secondary"
                  >
                    <Bookmark size={16} aria-hidden="true" />
                    Save Problem
                  </button>
                </>
              ) : (
                <p className="muted-note">
                  Problem adoption and saving are available to authenticated student accounts.
                </p>
              )}
            </div>
          </article>
        ) : null}
      </div>
    </div>
  );
}
