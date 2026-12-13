import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bookmark, CheckCircle2, FolderPlus, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  abandonProblem,
  adoptProblem,
  getProblemById,
  saveProblem,
  unsaveProblem,
} from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";

export function StudentProblemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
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
        return getProblemById(id);
      })
      .then((res) => {
        if (active) setProblem(res?.data?.problem || res?.data || null);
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
  }, [id, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const runAction = async (fn, successMsg, after) => {
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await fn();
      setFeedback({ type: "success", message: successMsg });
      reload();
      if (after) after();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Action failed.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-page">
      <Link to="/student/problems" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Explore Problems
      </Link>

      {loading ? (
        <LoadingState message="Loading problem details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : problem ? (
        <article className="details-card">
          <div className="badge-row">
            {problem.verificationStatus ? (
              <StatusBadge value={problem.verificationStatus} labelPrefix="Verification" />
            ) : null}
            {problem.isAdopted ? <StatusBadge value="adopted" /> : null}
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

          <div className="details-facts">
            {problem.category ? (
              <div className="fact-box">
                <span className="fact-label">Category</span>
                <span className="fact-value">{problem.category}</span>
              </div>
            ) : null}
            {problem.locationType ? (
              <div className="fact-box">
                <span className="fact-label">Location Type</span>
                <span className="fact-value">{problem.locationType}</span>
              </div>
            ) : null}
            {problem.problemType ? (
              <div className="fact-box">
                <span className="fact-label">Problem Type</span>
                <span className="fact-value">{problem.problemType}</span>
              </div>
            ) : null}
            {typeof problem.approxNoPeopleAffected !== "undefined" ? (
              <div className="fact-box">
                <span className="fact-label">People Affected</span>
                <span className="fact-value">{problem.approxNoPeopleAffected}</span>
              </div>
            ) : null}
          </div>

          <div className="details-section">
            <h2>Description</h2>
            <p className="details-body">
              {Array.isArray(problem.description)
                ? problem.description.join("\n")
                : problem.description}
            </p>
          </div>

          {problem.problemPhoto || problem.problemVideo ? (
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
                    View Photo
                  </a>
                ) : null}
                {problem.problemVideo ? (
                  <a
                    href={problem.problemVideo}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary-link"
                  >
                    View Video
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {feedback.message ? (
            <div
              className={`alert ${
                feedback.type === "success" ? "alert-success" : "alert-error"
              }`}
            >
              {feedback.message}
            </div>
          ) : null}

          <div className="details-actions">
            {problem.isAdopted ? (
              <button type="button" disabled className="btn-secondary">
                <CheckCircle2 size={16} aria-hidden="true" />
                Adopted
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => adoptProblem(id), "Problem adopted!")}
                className="btn-primary"
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                Adopt Problem
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                navigate(`/student/projects/create?problemId=${id}`)
              }
              className="btn-secondary"
            >
              <FolderPlus size={16} aria-hidden="true" />
              Create Project
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => saveProblem(id), "Problem saved.")}
              className="btn-secondary"
            >
              <Bookmark size={16} aria-hidden="true" />
              Save
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => unsaveProblem(id), "Removed from saved.")}
              className="btn-ghost"
            >
              Unsave
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Abandon this adopted problem?")) {
                  runAction(() => abandonProblem(id), "Problem abandoned.");
                }
              }}
              className="btn-ghost"
            >
              <XCircle size={15} aria-hidden="true" />
              Abandon
            </button>
          </div>
        </article>
      ) : null}
    </div>
  );
}
