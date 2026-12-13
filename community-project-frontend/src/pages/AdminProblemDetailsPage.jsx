import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  rejectAdminProblem,
  setProblemSeverityUrgency,
  setProblemVerificationStatus,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { getProblemById } from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";

export function AdminProblemDetailsPage() {
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [severity, setSeverity] = useState("moderate");
  const [urgency, setUrgency] = useState("moderate");
  const [rejectionReason, setRejectionReason] = useState("");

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
        if (!active) return;
        const p = res?.data?.problem || res?.data || null;
        setProblem(p);
        if (p?.severity) setSeverity(p.severity);
        if (p?.urgency) setUrgency(p.urgency);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load problem."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleSetVerification = async (verificationStatus) => {
    if (!window.confirm(`Set verification status to "${verificationStatus}"?`)) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await setProblemVerificationStatus(id, verificationStatus);
      setFeedback({ type: "success", message: `Verification status set to ${verificationStatus}.` });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update verification status.") });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setFeedback({ type: "error", message: "Please provide a rejection reason." });
      return;
    }
    if (!window.confirm("Reject this problem? The reporter will be notified.")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await rejectAdminProblem(id, rejectionReason.trim());
      setRejectionReason("");
      setFeedback({ type: "success", message: "Problem rejected." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to reject problem.") });
    } finally {
      setBusy(false);
    }
  };

  const handleSeverityUrgency = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await setProblemSeverityUrgency(id, severity, urgency);
      setFeedback({ type: "success", message: "Severity and urgency updated." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update severity and urgency.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-page">
      <Link to="/admin/problems" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Problems
      </Link>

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
        <LoadingState message="Loading problem details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : problem ? (
        <div className="stack-md">
          <article className="details-card">
            <div className="badge-row">
              <StatusBadge value={problem.verificationStatus || "pending"} labelPrefix="Verification" />
              {problem.status ? <StatusBadge value={problem.status} labelPrefix="Status" /> : null}
              {problem.severity ? <StatusBadge value={problem.severity} labelPrefix="Severity" /> : null}
              {problem.urgency ? <StatusBadge value={problem.urgency} labelPrefix="Urgency" /> : null}
            </div>
            <h1 className="details-title">{problem.title}</h1>
            <p className="details-body">{problem.description}</p>

            <div className="details-facts">
              <div className="fact-box">
                <span className="fact-label">Category</span>
                <span className="fact-value">{problem.category || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Location</span>
                <span className="fact-value">{problem.locationType || "—"}</span>
              </div>
              <div className="fact-box">
                <span className="fact-label">Submitted</span>
                <span className="fact-value">
                  {problem.createdAt ? new Date(problem.createdAt).toLocaleDateString() : "—"}
                </span>
              </div>
              <div className="fact-box">
                <span className="fact-label">People Affected</span>
                <span className="fact-value">{problem.approxNoPeopleAffected ?? "—"}</span>
              </div>
            </div>

            {problem.problemPhoto || problem.problemVideo ? (
              <div className="details-section">
                <h2>Supporting Media</h2>
                <div className="media-links">
                  {problem.problemPhoto ? (
                    <a href={problem.problemPhoto} target="_blank" rel="noreferrer" className="btn-secondary-link">
                      View Photo
                    </a>
                  ) : null}
                  {problem.problemVideo ? (
                    <a href={problem.problemVideo} target="_blank" rel="noreferrer" className="btn-secondary-link">
                      View Video
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}
          </article>

          <div className="portal-two-col">
            {/* Verification Controls */}
            <section className="card stack-md">
              <h2>Verification Decision</h2>
              <div className="actions-row" style={{ marginTop: 0 }}>
                <button
                  type="button"
                  onClick={() => handleSetVerification("verified")}
                  disabled={busy}
                  className="btn-primary"
                >
                  <Check size={15} /> Verify Problem
                </button>
                <button
                  type="button"
                  onClick={() => handleSetVerification("needs_revision")}
                  disabled={busy}
                  className="btn-secondary"
                >
                  Needs Revision
                </button>
              </div>

              <form onSubmit={handleReject} className="auth-form">
                <div className="form-group">
                  <label htmlFor="rej-reason">Reject with Reason</label>
                  <input
                    id="rej-reason"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this submission is rejected..."
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-secondary">
                  <X size={15} /> Reject Problem
                </button>
              </form>
            </section>

            {/* Severity & Urgency */}
            <section className="card">
              <h2>Set Severity &amp; Urgency</h2>
              <form onSubmit={handleSeverityUrgency} className="auth-form">
                <div className="form-group">
                  <label htmlFor="adm-sev">Severity</label>
                  <select
                    id="adm-sev"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="filter-select"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="adm-urg">Urgency</label>
                  <select
                    id="adm-urg"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="filter-select"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="urgent">Urgency</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <button type="submit" disabled={busy} className="btn-primary">
                  Save Severity &amp; Urgency
                </button>
              </form>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
