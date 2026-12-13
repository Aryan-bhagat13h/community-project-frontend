import { useCallback, useEffect, useState } from "react";
import { Send, Trash2, Upload } from "lucide-react";
import { getApiErrorMessage } from "../../api/axios";
import {
  createFinalReport,
  deleteFinalReport,
  deleteFinalReportDocument,
  getFinalReportById,
  getFinalReportEvaluation,
  listMyFinalReports,
  resubmitFinalReport,
  submitFinalReport,
  updateFinalReport,
  uploadFinalReportDocuments,
} from "../../api/finalReports.api";
import { StatusBadge } from "../StatusBadge";
import { LoadingState } from "../StateFeedback";

const DOC_CATEGORIES = [
  "final_report_pdf",
  "presentation",
  "user_manual",
  "source_archive",
  "certificate",
  "other",
];

export function FinalReportTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [report, setReport] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [title, setTitle] = useState("");
  const [executiveSummary, setExecutiveSummary] = useState("");
  const [objectivesText, setObjectivesText] = useState("");
  const [methodology, setMethodology] = useState("");
  const [impactAnalysis, setImpactAnalysis] = useState("");
  const [conclusion, setConclusion] = useState("");

  const [docCategory, setDocCategory] = useState("final_report_pdf");
  const [docFiles, setDocFiles] = useState([]);
  const [resubmitNote, setResubmitNote] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return listMyFinalReports();
      })
      .then(async (res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.finalReports || [];
        const match = list.find((r) => {
          const proj = r.project ?? r.projectId;
          const pid = typeof proj === "object" ? proj?._id || proj?.id : proj;
          return pid === projectId;
        });
        if (!match) {
          setReport(null);
          setEvaluation(null);
          setTitle("");
          setExecutiveSummary("");
          setObjectivesText("");
          setMethodology("");
          setImpactAnalysis("");
          setConclusion("");
          return;
        }
        let full = match;
        try {
          const detailRes = await getFinalReportById(match._id || match.id);
          if (detailRes?.data) full = detailRes.data;
        } catch {
          // fallback
        }
        if (!active) return;
        setReport(full);
        setTitle(full.title || "");
        setExecutiveSummary(full.executiveSummary || "");
        setObjectivesText(
          Array.isArray(full.objectivesAchieved) ? full.objectivesAchieved.join("\n") : ""
        );
        setMethodology(full.methodology || "");
        setImpactAnalysis(full.impactAnalysis || "");
        setConclusion(full.conclusion || "");
        try {
          const evalRes = await getFinalReportEvaluation(full._id || full.id);
          if (active) setEvaluation(evalRes?.data || null);
        } catch {
          if (active) setEvaluation(null);
        }
      })
      .catch((err) => {
        if (active) setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to load final report.") });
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

  const reportId = report?._id || report?.id;

  const buildPayload = () => {
    const objectivesAchieved = objectivesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      title: title.trim(),
      executiveSummary: executiveSummary.trim(),
      objectivesAchieved,
      methodology: methodology.trim(),
      ...(impactAnalysis.trim() ? { impactAnalysis: impactAnalysis.trim() } : {}),
      conclusion: conclusion.trim(),
    };
  };

  const validateBeforeSubmit = () => {
    if (title.trim().length < 3) return "Final Report Title must be at least 3 characters.";
    if (executiveSummary.trim().length < 20) return "Executive Summary must be at least 20 characters.";
    if (!objectivesText.trim()) return "Please list at least one Objective Achieved.";
    if (methodology.trim().length < 10) return "Methodology must be at least 10 characters.";
    if (conclusion.trim().length < 10) return "Conclusion must be at least 10 characters.";
    return "";
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const payload = buildPayload();
      if (reportId) {
        await updateFinalReport(reportId, payload);
        setFeedback({ type: "success", message: "Final report updated." });
      } else {
        await createFinalReport(projectId, payload);
        setFeedback({ type: "success", message: "Draft final report created." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save final report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDocs = async () => {
    if (!reportId || docFiles.length === 0) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("category", docCategory);
      for (const f of docFiles) {
        formData.append("files", f);
      }
      await uploadFinalReportDocuments(reportId, formData);
      setDocFiles([]);
      setFeedback({ type: "success", message: "Documents uploaded." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to upload documents.") });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!reportId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateFinalReport(reportId, buildPayload());
      await submitFinalReport(reportId);
      setFeedback({ type: "success", message: "Final report submitted for review!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to submit final report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleResubmit = async () => {
    if (!reportId) return;
    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setFeedback({ type: "error", message: validationErr });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateFinalReport(reportId, buildPayload());
      await resubmitFinalReport(reportId, resubmitNote.trim());
      setResubmitNote("");
      setFeedback({ type: "success", message: "Final report resubmitted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to resubmit final report.") });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!reportId) return;
    const reason = window.prompt("Enter reason for deleting this final report (min 5 characters):");
    if (!reason || reason.trim().length < 5) {
      if (reason !== null) {
        setFeedback({ type: "error", message: "Deletion reason must be at least 5 characters." });
      }
      return;
    }
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await deleteFinalReport(reportId, reason.trim());
      setFeedback({ type: "success", message: "Final report deleted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to delete final report.") });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading final report..." />;

  const documents = Array.isArray(report?.documents) ? report.documents : [];
  const reportStatus = report?.reviewStatus || report?.status || "draft";
  const editable = !reportId || reportStatus === "draft" || reportStatus === "changes_requested";
  const deletable = reportId && ["draft", "changes_requested", "rejected"].includes(reportStatus);

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <div className="card-header-row">
          <h2>Final Report</h2>
          <StatusBadge value={reportStatus} />
        </div>

        <form onSubmit={handleSave} className="auth-form">
          <div className="form-group">
            <label htmlFor="fr-title">Title *</label>
            <input
              id="fr-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!editable}
              placeholder="e.g. Community Water Quality Platform — Final Project Report"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="fr-exec">Executive Summary (min 20 chars) *</label>
            <textarea
              id="fr-exec"
              rows={2}
              value={executiveSummary}
              onChange={(e) => setExecutiveSummary(e.target.value)}
              disabled={!editable}
              placeholder="Summarize the problem, your solution, and key outcomes (at least 20 characters)..."
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="fr-obj">Objectives Achieved (one per line or comma-separated) *</label>
            <textarea
              id="fr-obj"
              rows={2}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              disabled={!editable}
              placeholder="e.g. Real-time telemetry, Automated alerts, Community dashboard"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="fr-meth">Methodology (min 10 chars) *</label>
            <textarea
              id="fr-meth"
              rows={2}
              value={methodology}
              onChange={(e) => setMethodology(e.target.value)}
              disabled={!editable}
              placeholder="Explain the engineering approach, tools, and validation process..."
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="fr-imp">Impact Analysis</label>
            <textarea
              id="fr-imp"
              rows={2}
              value={impactAnalysis}
              onChange={(e) => setImpactAnalysis(e.target.value)}
              disabled={!editable}
              placeholder="Describe measurable community impact, adoption, or sustainability..."
            />
          </div>
          <div className="form-group">
            <label htmlFor="fr-concl">Conclusion (min 10 chars) *</label>
            <textarea
              id="fr-concl"
              rows={2}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              disabled={!editable}
              placeholder="Summarize key learnings, limitations, and future scope..."
              required
            />
          </div>

          <div className="actions-row">
            {editable ? (
              <button type="submit" disabled={busy} className="btn-primary">
                {busy ? "Saving..." : reportId ? "Update Final Report" : "Create Draft Final Report"}
              </button>
            ) : null}
            {reportId && reportStatus === "draft" ? (
              <button type="button" onClick={handleSubmit} disabled={busy} className="btn-secondary">
                <Send size={15} aria-hidden="true" /> Submit Final Report
              </button>
            ) : null}
            {deletable ? (
              <button type="button" onClick={handleDelete} disabled={busy} className="btn-ghost">
                <Trash2 size={15} aria-hidden="true" /> Delete Final Report
              </button>
            ) : null}
          </div>
        </form>

        {reportId && reportStatus === "changes_requested" ? (
          <div className="resubmit-box">
            <div className="form-group">
              <label htmlFor="fr-resubmit">Resubmission Note</label>
              <input
                id="fr-resubmit"
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="Briefly describe the revisions made..."
              />
            </div>
            <button type="button" onClick={handleResubmit} disabled={busy} className="btn-primary">
              Resubmit Final Report
            </button>
          </div>
        ) : null}
      </div>

      {reportId ? (
        <div className="card">
          <h3>Final Report Documents</h3>
          <div className="toolbar-row">
            <select
              value={docCategory}
              onChange={(e) => setDocCategory(e.target.value)}
              className="filter-select"
            >
              {DOC_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <input
              type="file"
              multiple
              onChange={(e) => setDocFiles(Array.from(e.target.files || []))}
            />
            <button
              type="button"
              onClick={handleUploadDocs}
              disabled={busy || docFiles.length === 0}
              className="btn-secondary"
            >
              <Upload size={15} aria-hidden="true" /> Upload Documents
            </button>
          </div>

          {documents.length > 0 ? (
            <ul className="compact-list">
              {documents.map((doc) => {
                const did = doc._id || doc.id;
                return (
                  <li key={did} className="compact-list-item">
                    <div>
                      <a href={doc.url || doc.fileUrl} target="_blank" rel="noreferrer">
                        {doc.name || doc.originalName || doc.filename || "Document"}
                      </a>
                      {doc.category ? <span className="tech-chip">{doc.category}</span> : null}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        deleteFinalReportDocument(reportId, did)
                          .then(() => {
                            setFeedback({ type: "success", message: "Document deleted." });
                            reload();
                          })
                          .catch((err) =>
                            setFeedback({
                              type: "error",
                              message: getApiErrorMessage(err, "Could not delete document."),
                            })
                          )
                      }
                      className="btn-ghost"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted-note">No documents uploaded yet.</p>
          )}
        </div>
      ) : null}

      {evaluation ? (
        <div className="card">
          <h3>Evaluation &amp; Faculty Feedback</h3>
          {evaluation.grade ? <p><strong>Grade:</strong> {evaluation.grade}</p> : null}
          {evaluation.feedback ? <p><strong>Feedback:</strong> {evaluation.feedback}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
