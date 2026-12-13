import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Edit3, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  deleteProblem,
  getProblemById,
  updateProblem,
} from "../api/problems.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";

const LIFECYCLE_STAGES = [
  "Problem Submitted",
  "Verification",
  "Adoption",
  "Project Development",
  "Prototype",
  "Testing",
  "Final Report",
  "Impact Assessment",
];

function computeCurrentStageIndex(problem, relatedProject) {
  const projStatus = String(relatedProject?.status || "").toLowerCase();
  const probStatus = String(problem?.status || "").toLowerCase();
  const status = projStatus || probStatus;

  if (status === "completed") return 7;
  if (status === "final_report_submitted") return 6;
  if (status === "testing" || status === "testing_approved") return 5;
  if (status === "prototype_submitted" || status === "prototype_approved") return 4;
  if (status === "proposal_submitted" || status === "proposal_approved") return 3;
  if (problem?.isAdopted || probStatus === "adopted" || probStatus === "in_progress") return 2;
  if (problem?.verificationStatus === "verified") return 1;
  return 0;
}

export function ReporterProblemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [problem, setProblem] = useState(null);
  const [relatedProject, setRelatedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteReason, setDeleteReason] = useState("");
  const [showDelete, setShowDelete] = useState(false);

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
        const data = res?.data;
        const prob = data?.problem || data || null;
        setProblem(prob);
        const linkedProject =
          data?.project ||
          prob?.project ||
          (typeof prob?.projectId === "object" ? prob.projectId : null);
        setRelatedProject(linkedProject);
        if (prob) {
          setEditTitle(prob.title || "");
          setEditDesc(
            Array.isArray(prob.description)
              ? prob.description.join("\n")
              : prob.description || ""
          );
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load problem tracking details."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const verificationStatus = problem?.verificationStatus || "pending";
  const canEdit =
    verificationStatus === "pending" || verificationStatus === "needs_revision";

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateProblem(id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
      });
      setFeedback({ type: "success", message: "Problem updated successfully." });
      setEditing(false);
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update problem.") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!deleteReason.trim()) {
      setFeedback({ type: "error", message: "Please enter a reason for deleting this problem." });
      return;
    }
    if (!window.confirm("Are you sure you want to delete this problem submission?")) return;
    setSaving(true);
    try {
      await deleteProblem(id, deleteReason.trim());
      navigate("/reporter/problems");
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to delete problem.") });
      setSaving(false);
    }
  };

  const stageIndex = problem ? computeCurrentStageIndex(problem, relatedProject) : 0;

  return (
    <div className="portal-page">
      <Link to="/reporter/problems" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Submissions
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
        <LoadingState message="Loading problem tracking details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : problem ? (
        <div className="stack-md">
          {/* Problem Information */}
          <article className="details-card">
            <div className="card-header-row">
              <div className="badge-row">
                <StatusBadge value={verificationStatus} labelPrefix="Verification" />
                {problem.status ? <StatusBadge value={problem.status} labelPrefix="Status" /> : null}
                {problem.severity ? <StatusBadge value={problem.severity} labelPrefix="Severity" /> : null}
                {problem.urgency ? <StatusBadge value={problem.urgency} labelPrefix="Urgency" /> : null}
              </div>
              <div className="actions-row" style={{ marginTop: 0 }}>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="btn-secondary"
                  >
                    <Edit3 size={14} aria-hidden="true" /> {editing ? "Cancel" : "Edit"}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setShowDelete((v) => !v)}
                  className="btn-ghost"
                >
                  <Trash2 size={14} aria-hidden="true" /> Delete
                </button>
              </div>
            </div>

            {editing ? (
              <form onSubmit={handleUpdate} className="auth-form">
                <div className="form-group">
                  <label htmlFor="ed-title">Title</label>
                  <input
                    id="ed-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="ed-desc">Description</label>
                  <textarea
                    id="ed-desc"
                    rows={4}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>
            ) : (
              <>
                <h1 className="details-title">{problem.title}</h1>
                <p className="details-body">{problem.description}</p>
              </>
            )}

            {showDelete ? (
              <form onSubmit={handleDelete} className="resubmit-box">
                <div className="form-group">
                  <label htmlFor="del-reason">Reason for deletion *</label>
                  <input
                    id="del-reason"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="e.g. Issue has already been resolved locally"
                    required
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-secondary">
                  Confirm Delete
                </button>
              </form>
            ) : null}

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

            {problem.rejectionReason ? (
              <div className="alert alert-error" style={{ marginTop: "1rem" }}>
                <strong>Admin Feedback / Rejection Reason:</strong> {problem.rejectionReason}
              </div>
            ) : null}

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
                      View Uploaded Photo
                    </a>
                  ) : null}
                  {problem.problemVideo ? (
                    <a
                      href={problem.problemVideo}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary-link"
                    >
                      View Uploaded Video
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}
          </article>

          {/* Problem Lifecycle Tracking */}
          <section className="card">
            <div className="card-header-row">
              <h2>Problem Lifecycle Tracking</h2>
              {problem.isRejected || verificationStatus === "rejected" ? (
                <StatusBadge value="rejected" labelPrefix="Verification" />
              ) : verificationStatus === "needs_revision" ? (
                <StatusBadge value="needs_revision" labelPrefix="Verification" />
              ) : null}
            </div>
            <ol className="lifecycle-track">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const isRejectedStage =
                  idx === 1 &&
                  (problem.isRejected || verificationStatus === "rejected");
                const stateClass = isRejectedStage
                  ? "is-upcoming"
                  : idx < stageIndex
                    ? "is-done"
                    : idx === stageIndex
                      ? "is-current"
                      : "is-upcoming";
                return (
                  <li key={stage} className={`lifecycle-step ${stateClass}`}>
                    <span className="lifecycle-index">
                      {idx < stageIndex && !isRejectedStage ? (
                        <CheckCircle2 size={14} aria-hidden="true" />
                      ) : (
                        String(idx + 1).padStart(2, "0")
                      )}
                    </span>
                    <span className="lifecycle-name">
                      {stage}
                      {isRejectedStage ? " (Rejected)" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Related Public Project Information */}
          {relatedProject ? (
            <section className="card">
              <div className="card-header-row">
                <h2>Related Solution Project</h2>
                {relatedProject.status ? <StatusBadge value={relatedProject.status} /> : null}
              </div>
              <p>
                <strong>{relatedProject.projectName || relatedProject.title}</strong>
              </p>
              {relatedProject._id ? (
                <Link to={`/projects/${relatedProject._id}`} className="btn-secondary-link">
                  View Public Project Details
                </Link>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
