import { useCallback, useEffect, useState } from "react";
import { Send, Trash2, Upload } from "lucide-react";
import { getApiErrorMessage } from "../../api/axios";
import {
  createPrototype,
  deletePrototype,
  deletePrototypeAttachment,
  getPrototypeById,
  getPrototypeFeedback,
  listProjectPrototypes,
  resubmitPrototype,
  submitPrototype,
  updatePrototype,
  uploadPrototypeAttachments,
} from "../../api/prototypes.api";
import { StatusBadge } from "../StatusBadge";
import { LoadingState } from "../StateFeedback";

export function PrototypeTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [prototypes, setPrototypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("software");
  const [technologiesText, setTechnologiesText] = useState("");
  const [completedFeaturesText, setCompletedFeaturesText] = useState("");
  const [testingSummary, setTestingSummary] = useState("");
  const [testingResults, setTestingResults] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [files, setFiles] = useState([]);
  const [resubmitNote, setResubmitNote] = useState("");
  const [reviewFeedback, setReviewFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return listProjectPrototypes(projectId);
      })
      .then(async (res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.prototypes || [];
        setPrototypes(list);
        if (list.length > 0) {
          const summary = list[0];
          let latest = summary;
          try {
            const detailRes = await getPrototypeById(summary._id || summary.id);
            if (detailRes?.data) latest = detailRes.data;
          } catch {
            // fallback
          }
          if (!active) return;
          setPrototypes([latest, ...list.slice(1)]);
          setTitle(latest.title || "");
          setDescription(latest.description || "");
          setType(latest.type || "software");
          setTechnologiesText(
            Array.isArray(latest.technologies) ? latest.technologies.join(", ") : ""
          );
          setCompletedFeaturesText(
            Array.isArray(latest.completedFeatures) ? latest.completedFeatures.join(", ") : ""
          );
          setTestingSummary(latest.testingSummary || "");
          setTestingResults(latest.testingResults || "");
          setDemoUrl(latest.demoUrl || "");
          setRepositoryUrl(latest.repositoryUrl || "");
          try {
            const fbRes = await getPrototypeFeedback(latest._id || latest.id);
            if (active) setReviewFeedback(fbRes?.data || null);
          } catch {
            if (active) setReviewFeedback(null);
          }
        } else {
          setTitle("");
          setDescription("");
          setType("software");
          setTechnologiesText("");
          setCompletedFeaturesText("");
          setTestingSummary("");
          setTestingResults("");
          setDemoUrl("");
          setRepositoryUrl("");
          setReviewFeedback(null);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: "error",
            message: getApiErrorMessage(err, "Failed to load prototypes."),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, reloadTick]);

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1);
    onRefreshProject();
  }, [onRefreshProject]);

  const latest = prototypes[0] || null;
  const latestId = latest?._id || latest?.id;

  const buildPayload = () => ({
    title: title.trim(),
    description: description.trim(),
    type: type.trim(),
    technologies: technologiesText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    completedFeatures: completedFeaturesText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    ...(testingSummary.trim() ? { testingSummary: testingSummary.trim() } : {}),
    ...(testingResults.trim() ? { testingResults: testingResults.trim() } : {}),
    ...(demoUrl.trim() ? { demoUrl: demoUrl.trim() } : {}),
    ...(repositoryUrl.trim() ? { repositoryUrl: repositoryUrl.trim() } : {}),
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const payload = buildPayload();
      if (latestId) {
        await updatePrototype(latestId, payload);
        setFeedback({ type: "success", message: "Prototype updated." });
      } else {
        await createPrototype(projectId, payload);
        setFeedback({ type: "success", message: "Prototype draft created." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save prototype.") });
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    if (!latestId || files.length === 0) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }
      await uploadPrototypeAttachments(latestId, formData);
      setFiles([]);
      setFeedback({ type: "success", message: "Attachments uploaded." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to upload files.") });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAttachment = async (attId) => {
    if (!latestId) return;
    try {
      await deletePrototypeAttachment(latestId, attId);
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not delete attachment.") });
    }
  };

  const validateBeforeSubmit = () => {
    if (title.trim().length < 3) return "Prototype Title must be at least 3 characters.";
    if (!type.trim()) return "Please enter a Prototype Type (software, hardware, or hybrid).";
    if (!description.trim()) return "Please enter a Prototype Description.";
    if (!completedFeaturesText.trim()) return "Please list at least one Completed Feature (comma-separated).";
    if (type.trim().toLowerCase() === "software" && !repositoryUrl.trim()) {
      return "Repository URL is required for software prototypes (e.g. https://github.com/org/repo).";
    }
    if (!testingSummary.trim()) return "Please enter a Testing Summary before submitting.";
    if (!testingResults.trim()) return "Please enter Testing Results before submitting.";
    return "";
  };

  const handleSubmit = async () => {
    if (!latestId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updatePrototype(latestId, buildPayload());
      await submitPrototype(latestId);
      setFeedback({ type: "success", message: "Prototype submitted for review!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to submit prototype.") });
    } finally {
      setBusy(false);
    }
  };

  const handleResubmit = async () => {
    if (!latestId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updatePrototype(latestId, buildPayload());
      await resubmitPrototype(latestId, resubmitNote.trim());
      setResubmitNote("");
      setFeedback({ type: "success", message: "Prototype resubmitted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to resubmit prototype.") });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!latestId || !window.confirm("Delete this prototype?")) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await deletePrototype(latestId);
      setFeedback({ type: "success", message: "Prototype deleted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to delete prototype.") });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading prototype..." />;

  const attachments = Array.isArray(latest?.attachments) ? latest.attachments : [];
  const latestStatus = latest?.reviewStatus || latest?.status || "draft";
  const editable = !latestId || latestStatus === "draft" || latestStatus === "changes_requested";
  const deletable = latestId && ["draft", "changes_requested", "rejected"].includes(latestStatus);

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <div className="card-header-row">
          <h2>Prototype</h2>
          <StatusBadge value={latestStatus} />
        </div>

        <form onSubmit={handleSave} className="auth-form">
          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="proto-title">Title *</label>
              <input
                id="proto-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sensor Hub v1.0 Prototype"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="proto-type">Type *</label>
              <input
                id="proto-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="software, hardware, or hybrid"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="proto-desc">Description *</label>
            <textarea
              id="proto-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this prototype builds, its core modules, and current capabilities..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="proto-tech">Technologies (comma-separated)</label>
            <input
              id="proto-tech"
              value={technologiesText}
              onChange={(e) => setTechnologiesText(e.target.value)}
              disabled={!editable}
              placeholder="e.g. React, Node.js, MongoDB, MQTT"
            />
          </div>

          <div className="form-group">
            <label htmlFor="proto-feat">Completed Features (comma-separated, required to submit)</label>
            <input
              id="proto-feat"
              value={completedFeaturesText}
              onChange={(e) => setCompletedFeaturesText(e.target.value)}
              disabled={!editable}
              placeholder="e.g. User auth, Sensor telemetry, Alert dashboard"
            />
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="proto-demo">Demo URL</label>
              <input
                id="proto-demo"
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="proto-repo">Repository URL</label>
              <input
                id="proto-repo"
                type="url"
                value={repositoryUrl}
                onChange={(e) => setRepositoryUrl(e.target.value)}
                disabled={!editable}
                placeholder="https://github.com/..."
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="proto-tsum">Testing Summary (required to submit)</label>
            <textarea
              id="proto-tsum"
              rows={2}
              value={testingSummary}
              onChange={(e) => setTestingSummary(e.target.value)}
              disabled={!editable}
              placeholder="Summarize how you tested the prototype..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="proto-tres">Testing Results (required to submit)</label>
            <textarea
              id="proto-tres"
              rows={2}
              value={testingResults}
              onChange={(e) => setTestingResults(e.target.value)}
              disabled={!editable}
              placeholder="Describe key test outcomes and metrics..."
            />
          </div>

          <div className="actions-row">
            {editable ? (
              <button type="submit" disabled={busy} className="btn-primary">
                {busy ? "Saving..." : latestId ? "Update Prototype" : "Create Prototype Draft"}
              </button>
            ) : null}
            {latestId && latestStatus === "draft" ? (
              <button type="button" onClick={handleSubmit} disabled={busy} className="btn-secondary">
                <Send size={15} aria-hidden="true" /> Submit Prototype
              </button>
            ) : null}
            {deletable ? (
              <button type="button" onClick={handleDelete} disabled={busy} className="btn-ghost">
                <Trash2 size={15} aria-hidden="true" /> Delete Prototype
              </button>
            ) : null}
          </div>
        </form>

        {latestId && latestStatus === "changes_requested" ? (
          <div className="resubmit-box">
            <div className="form-group">
              <label htmlFor="proto-resubmit">Resubmission Note</label>
              <input
                id="proto-resubmit"
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="Briefly describe what you updated after feedback..."
              />
            </div>
            <button type="button" onClick={handleResubmit} disabled={busy} className="btn-primary">
              Resubmit Prototype
            </button>
          </div>
        ) : null}
      </div>

      {latestId ? (
        <div className="card">
          <h3>Attachments (Max 5 files, 50 MB each)</h3>
          <div className="toolbar-row">
            <input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
            <button
              type="button"
              onClick={handleUpload}
              disabled={busy || files.length === 0}
              className="btn-secondary"
            >
              <Upload size={15} aria-hidden="true" /> Upload Files
            </button>
          </div>
          {attachments.length > 0 ? (
            <ul className="compact-list">
              {attachments.map((att) => {
                const aid = att._id || att.id;
                return (
                  <li key={aid} className="compact-list-item">
                    <a href={att.url || att.fileUrl} target="_blank" rel="noreferrer">
                      {att.name || att.originalName || att.filename || "Attachment"}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteAttachment(aid)}
                      className="btn-ghost"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted-note">No attachments uploaded yet.</p>
          )}
        </div>
      ) : null}

      {reviewFeedback?.feedback || reviewFeedback?.comments?.length ? (
        <div className="card">
          <h3>Faculty Review Feedback</h3>
          {reviewFeedback.feedback ? <p>{reviewFeedback.feedback}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
