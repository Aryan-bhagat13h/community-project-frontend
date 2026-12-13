import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  adoptProblem,
  getSavedProblems,
  unsaveProblem,
} from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function SavedProblemsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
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
        return getSavedProblems();
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : res?.data?.problems || res?.data?.savedProblems || [];
        setItems(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load saved problems."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleUnsave = async (problemId) => {
    setFeedback({ type: "", message: "" });
    try {
      await unsaveProblem(problemId);
      setFeedback({ type: "success", message: "Removed from saved problems." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to remove.") });
    }
  };

  const handleAdopt = async (problemId) => {
    setFeedback({ type: "", message: "" });
    try {
      await adoptProblem(problemId);
      setFeedback({ type: "success", message: "Problem adopted!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to adopt.") });
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Saved Problems</h1>
          <p className="portal-subtitle">
            Problems you have bookmarked for review or adoption.
          </p>
        </div>
        <Link to="/student/problems" className="btn-secondary-link">
          Explore More
        </Link>
      </div>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Loading saved problems..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No saved problems yet"
          description="Browse the problem repository and save challenges to revisit them here."
          action={
            <Link to="/student/problems" className="btn-primary-link">
              Explore Problems
            </Link>
          }
        />
      ) : (
        <div className="three-col-grid">
          {items.map((entry) => {
            const prob =
              entry.problem ||
              (typeof entry.problemId === "object" ? entry.problemId : null) ||
              entry;
            const pid = prob._id || prob.id;
            const isAdopted = Boolean(prob.isAdopted);
            const desc = Array.isArray(prob.description)
              ? prob.description.join(" ")
              : prob.description || "";
            return (
              <article key={pid} className="entity-card">
                <div className="badge-row">
                  {isAdopted ? <StatusBadge value="adopted" /> : null}
                  {prob.status ? <StatusBadge value={prob.status} /> : null}
                  {prob.severity ? <StatusBadge value={prob.severity} /> : null}
                </div>
                <h3 className="entity-card-title">
                  <Link to={`/student/problems/${pid}`} className="entity-card-link">
                    {prob.title}
                  </Link>
                </h3>
                <p className="entity-card-desc">
                  {desc.length > 120 ? `${desc.slice(0, 120)}...` : desc}
                </p>
                <div className="actions-row">
                  {isAdopted ? (
                    <button type="button" disabled className="btn-secondary">
                      <CheckCircle2 size={14} aria-hidden="true" /> Adopted
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAdopt(pid)}
                      className="btn-primary"
                    >
                      <CheckCircle2 size={14} aria-hidden="true" /> Adopt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleUnsave(pid)}
                    className="btn-secondary"
                  >
                    <Trash2 size={14} aria-hidden="true" /> Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
