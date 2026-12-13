import { useState } from "react";
import { getApiErrorMessage } from "../../api/axios";
import { postProjectProgress } from "../../api/projects.api";

export function ActivityTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [percentComplete, setPercentComplete] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const updates = Array.isArray(project.progressUpdates)
    ? project.progressUpdates
    : Array.isArray(project.updates)
      ? project.updates
      : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    setFeedback({ type: "", message: "" });
    try {
      await postProjectProgress(projectId, {
        title: title.trim(),
        description: description.trim(),
        ...(percentComplete !== "" ? { percentComplete: Number(percentComplete) } : {}),
        ...(nextSteps.trim() ? { nextSteps: nextSteps.trim() } : {}),
      });
      setTitle("");
      setDescription("");
      setPercentComplete("");
      setNextSteps("");
      setFeedback({ type: "success", message: "Progress update posted and mentor notified." });
      onRefreshProject();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to post progress update.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <h2>Post Progress Update</h2>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="act-title">Update Title *</label>
              <input
                id="act-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Completed sensor calibration"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="act-pct">Percent Complete (0-100)</label>
              <input
                id="act-pct"
                type="number"
                min={0}
                max={100}
                value={percentComplete}
                onChange={(e) => setPercentComplete(e.target.value)}
                placeholder="e.g. 60"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="act-desc">Description *</label>
            <textarea
              id="act-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="act-next">Next Steps</label>
            <input
              id="act-next"
              value={nextSteps}
              onChange={(e) => setNextSteps(e.target.value)}
              placeholder="Optional next milestone..."
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Posting..." : "Post Progress Update"}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Activity &amp; Progress History</h3>
        {updates.length === 0 ? (
          <p className="muted-note">No progress updates recorded yet.</p>
        ) : (
          <ul className="compact-list">
            {updates.map((u, i) => (
              <li key={u._id || i} className="compact-list-item">
                <div>
                  <p className="item-title">{u.title}</p>
                  <p className="item-sub">{u.description}</p>
                  {u.createdAt ? (
                    <p className="item-sub">{new Date(u.createdAt).toLocaleString()}</p>
                  ) : null}
                </div>
                {typeof u.percentComplete === "number" ? (
                  <span className="progress-pill">{u.percentComplete}%</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
