import { useState } from "react";
import { CheckCircle2, ExternalLink, MessageSquarePlus, Play, RotateCcw, XCircle } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  addPrototypeComment,
  approveFacultyFinalReport,
  approveFacultyProposal,
  approveFacultyPrototype,
  approveFacultyTestReport,
  rejectFacultyFinalReport,
  rejectFacultyProposal,
  rejectFacultyPrototype,
  rejectFacultyTestReport,
  requestFinalReportChanges,
  requestPrototypeChanges,
  requestTestReportChanges,
  savePrototypeReview,
  sendProposalSuggestions,
  startFinalReportReview,
  startProposalReview,
  startTestReportReview,
} from "../api/faculty.api";
import { StatusBadge } from "./StatusBadge";

export function ReviewInterface({
  type,
  submission,
  history = [],
  onActionComplete,
  onClose,
}) {
  const id = submission._id || submission.id;
  const project =
    typeof submission.projectId === "object"
      ? submission.projectId
      : submission.project;

  const [busy, setBusy] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: "", message: "" });

  // Common feedback / decision inputs
  const [feedbackText, setFeedbackText] = useState("");
  const [suggestionsText, setSuggestionsText] = useState("");
  const [sectionText, setSectionText] = useState("");

  // Prototype review fields
  const [protoSummary, setProtoSummary] = useState("");
  const [protoStrengths, setProtoStrengths] = useState("");
  const [protoWeaknesses, setProtoWeaknesses] = useState("");

  // Test report scores
  const [testingMethodScore, setTestingMethodScore] = useState("");
  const [testCoverageScore, setTestCoverageScore] = useState("");
  const [resultAccuracyScore, setResultAccuracyScore] = useState("");
  const [evidenceScore, setEvidenceScore] = useState("");

  // Final report required scores
  const [completenessScore, setCompletenessScore] = useState("");
  const [technicalDepthScore, setTechnicalDepthScore] = useState("");
  const [impactScore, setImpactScore] = useState("");
  const [documentationScore, setDocumentationScore] = useState("");
  const [presentationScore, setPresentationScore] = useState("");
  const [grade, setGrade] = useState("");

  const parseList = (str) =>
    String(str || "")
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const runAction = async (confirmMsg, fn, successMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(true);
    setFeedbackMsg({ type: "", message: "" });
    try {
      await fn();
      setFeedbackMsg({ type: "success", message: successMsg });
      if (onActionComplete) onActionComplete();
    } catch (err) {
      setFeedbackMsg({
        type: "error",
        message: getApiErrorMessage(err, "Review action failed."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStartReview = () => {
    if (type === "proposal") {
      return runAction(null, () => startProposalReview(id), "Proposal review started.");
    }
    if (type === "test-report") {
      return runAction(null, () => startTestReportReview(id), "Test report review started.");
    }
    if (type === "final-report") {
      return runAction(null, () => startFinalReportReview(id), "Final report review started.");
    }
    return null;
  };

  const handleApprove = () => {
    if (type === "proposal") {
      return runAction(
        "Approve this proposal?",
        () => approveFacultyProposal(id),
        "Proposal approved."
      );
    }
    if (type === "prototype") {
      return runAction(
        "Approve this prototype?",
        () => approveFacultyPrototype(id, feedbackText.trim()),
        "Prototype approved."
      );
    }
    if (type === "test-report") {
      return runAction(
        "Approve this test report?",
        () =>
          approveFacultyTestReport(id, {
            ...(testingMethodScore !== "" ? { testingMethodScore: Number(testingMethodScore) } : {}),
            ...(testCoverageScore !== "" ? { testCoverageScore: Number(testCoverageScore) } : {}),
            ...(resultAccuracyScore !== "" ? { resultAccuracyScore: Number(resultAccuracyScore) } : {}),
            ...(evidenceScore !== "" ? { evidenceScore: Number(evidenceScore) } : {}),
            ...(feedbackText.trim() ? { feedback: feedbackText.trim() } : {}),
            ...(suggestionsText.trim() ? { suggestions: parseList(suggestionsText) } : {}),
          }),
        "Test report approved."
      );
    }
    if (type === "final-report") {
      if (
        completenessScore === "" ||
        technicalDepthScore === "" ||
        impactScore === "" ||
        documentationScore === "" ||
        presentationScore === ""
      ) {
        setFeedbackMsg({
          type: "error",
          message: "All 5 evaluation scores (1–5) are required to approve a final report.",
        });
        return;
      }
      return runAction(
        "Approve this final report with these scores?",
        () =>
          approveFacultyFinalReport(id, {
            completenessScore: Number(completenessScore),
            technicalDepthScore: Number(technicalDepthScore),
            impactScore: Number(impactScore),
            documentationScore: Number(documentationScore),
            presentationScore: Number(presentationScore),
            ...(grade.trim() ? { grade: grade.trim() } : {}),
            ...(feedbackText.trim() ? { feedback: feedbackText.trim() } : {}),
            ...(suggestionsText.trim() ? { suggestions: parseList(suggestionsText) } : {}),
          }),
        "Final report approved."
      );
    }
  };

  const handleRequestChanges = () => {
    if (type === "proposal") {
      if (!feedbackText.trim()) {
        setFeedbackMsg({ type: "error", message: "Enter suggestion feedback message." });
        return;
      }
      return runAction(
        "Send revision suggestions to the team?",
        () =>
          sendProposalSuggestions(id, [
            {
              ...(sectionText.trim() ? { section: sectionText.trim() } : {}),
              message: feedbackText.trim(),
            },
          ]),
        "Revision suggestions sent."
      );
    }
    if (type === "prototype") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Feedback must be at least 10 characters when requesting prototype changes.",
        });
        return;
      }
      return runAction(
        "Request changes on this prototype?",
        () =>
          requestPrototypeChanges(id, {
            feedback: feedbackText.trim(),
            ...(suggestionsText.trim() ? { requestedChanges: suggestionsText.trim() } : {}),
          }),
        "Changes requested on prototype."
      );
    }
    if (type === "test-report") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Feedback must be at least 10 characters when requesting test report changes.",
        });
        return;
      }
      if (!suggestionsText.trim()) {
        setFeedbackMsg({
          type: "error",
          message: "Enter at least one required change in Suggestions / Required Changes.",
        });
        return;
      }
      return runAction(
        "Request changes on this test report?",
        () =>
          requestTestReportChanges(id, {
            ...(testingMethodScore !== "" ? { testingMethodScore: Number(testingMethodScore) } : {}),
            ...(testCoverageScore !== "" ? { testCoverageScore: Number(testCoverageScore) } : {}),
            ...(resultAccuracyScore !== "" ? { resultAccuracyScore: Number(resultAccuracyScore) } : {}),
            ...(evidenceScore !== "" ? { evidenceScore: Number(evidenceScore) } : {}),
            feedback: feedbackText.trim(),
            requiredChanges: parseList(suggestionsText),
          }),
        "Changes requested on test report."
      );
    }
    if (type === "final-report") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Feedback must be at least 10 characters when requesting final report changes.",
        });
        return;
      }
      if (!suggestionsText.trim()) {
        setFeedbackMsg({
          type: "error",
          message: "Enter at least one required change in Suggestions / Required Changes.",
        });
        return;
      }
      return runAction(
        "Request changes on this final report?",
        () =>
          requestFinalReportChanges(id, {
            ...(completenessScore !== "" ? { completenessScore: Number(completenessScore) } : {}),
            ...(technicalDepthScore !== "" ? { technicalDepthScore: Number(technicalDepthScore) } : {}),
            ...(impactScore !== "" ? { impactScore: Number(impactScore) } : {}),
            ...(documentationScore !== "" ? { documentationScore: Number(documentationScore) } : {}),
            ...(presentationScore !== "" ? { presentationScore: Number(presentationScore) } : {}),
            requiredChanges: parseList(suggestionsText),
            feedback: feedbackText.trim(),
          }),
        "Changes requested on final report."
      );
    }
  };

  const handleReject = () => {
    if (type === "proposal") {
      if (!feedbackText.trim()) {
        setFeedbackMsg({ type: "error", message: "Rejection reason is required." });
        return;
      }
      return runAction(
        "Reject this proposal? Project status will move to on_hold.",
        () => rejectFacultyProposal(id, feedbackText.trim()),
        "Proposal rejected."
      );
    }
    if (type === "prototype") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Reason/feedback must be at least 10 characters to reject a prototype.",
        });
        return;
      }
      return runAction(
        "Reject this prototype?",
        () => rejectFacultyPrototype(id, { feedback: feedbackText.trim() }),
        "Prototype rejected."
      );
    }
    if (type === "test-report") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Rejection reason must be at least 10 characters.",
        });
        return;
      }
      return runAction(
        "Reject this test report?",
        () => rejectFacultyTestReport(id, { feedback: feedbackText.trim() }),
        "Test report rejected."
      );
    }
    if (type === "final-report") {
      if (feedbackText.trim().length < 10) {
        setFeedbackMsg({
          type: "error",
          message: "Rejection reason must be at least 10 characters.",
        });
        return;
      }
      return runAction(
        "Reject this final report? Project status will move to on_hold.",
        () => rejectFacultyFinalReport(id, { feedback: feedbackText.trim() }),
        "Final report rejected."
      );
    }
  };

  const handleSaveProtoReview = () => {
    return runAction(
      null,
      () =>
        savePrototypeReview(id, {
          ...(protoSummary.trim() ? { summary: protoSummary.trim() } : {}),
          ...(protoStrengths.trim() ? { strengths: protoStrengths.trim() } : {}),
          ...(protoWeaknesses.trim() ? { weaknesses: protoWeaknesses.trim() } : {}),
        }),
      "Prototype review notes saved."
    );
  };

  const handleAddProtoComment = () => {
    if (!feedbackText.trim()) return;
    return runAction(
      null,
      () =>
        addPrototypeComment(id, {
          text: feedbackText.trim(),
          ...(sectionText.trim() ? { section: sectionText.trim() } : {}),
          visibleToTeam: true,
        }),
      "Review comment added."
    );
  };

  const files =
    submission.attachments ||
    submission.testEvidence ||
    submission.evidence ||
    submission.documents ||
    [];

  const formatTimeline = (tl) => {
    if (!tl) return null;
    if (typeof tl === "string") return tl;
    const parts = [];
    if (tl.startDate) parts.push(`Start: ${new Date(tl.startDate).toLocaleDateString()}`);
    if (tl.endDate) parts.push(`End: ${new Date(tl.endDate).toLocaleDateString()}`);
    if (Array.isArray(tl.milestones) && tl.milestones.length > 0) {
      parts.push(`${tl.milestones.length} milestone(s)`);
    }
    if (Array.isArray(tl.deliverables) && tl.deliverables.length > 0) {
      parts.push(`${tl.deliverables.length} deliverable(s)`);
    }
    return parts.join(" • ") || null;
  };
  const timelineText = formatTimeline(submission.timeline);

  return (
    <div className="stack-md">
      {feedbackMsg.message ? (
        <div
          className={`alert ${
            feedbackMsg.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedbackMsg.message}
        </div>
      ) : null}

      {/* Submission Details */}
      <div className="card">
        <div className="card-header-row">
          <div>
            <div className="badge-row">
              <StatusBadge value={submission.reviewStatus || submission.status || "submitted"} />
              {project?.projectName ? (
                <span className="tech-chip">Project: {project.projectName}</span>
              ) : null}
            </div>
            <h2 style={{ marginTop: "0.5rem" }}>{submission.title || "Submission"}</h2>
          </div>
          {onClose ? (
            <button type="button" onClick={onClose} className="btn-secondary">
              Back to Queue
            </button>
          ) : null}
        </div>

        {/* Type-specific details */}
        {type === "proposal" ? (
          <div className="stack-sm">
            <p><strong>People Affected:</strong> {submission.peopleAffected ?? "—"}</p>
            <p><strong>Solution Description:</strong> {submission.solutionDescription || "—"}</p>
            <p><strong>How It Works:</strong> {submission.howItWorks || "—"}</p>
            {timelineText ? <p><strong>Timeline:</strong> {timelineText}</p> : null}
          </div>
        ) : null}

        {type === "prototype" ? (
          <div className="stack-sm">
            <p><strong>Type:</strong> {submission.type || "—"}</p>
            <p><strong>Description:</strong> {submission.description || "—"}</p>
            <div className="actions-row">
              {submission.demoUrl ? (
                <a href={submission.demoUrl} target="_blank" rel="noreferrer" className="btn-secondary-link">
                  Demo Link <ExternalLink size={14} />
                </a>
              ) : null}
              {submission.repositoryUrl ? (
                <a href={submission.repositoryUrl} target="_blank" rel="noreferrer" className="btn-secondary-link">
                  Repository <ExternalLink size={14} />
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {type === "test-report" ? (
          <div className="stack-sm">
            <p><strong>Testing Method:</strong> {submission.testingMethod || "—"}</p>
            <p><strong>Environment:</strong> {submission.environment || "—"}</p>
            <p><strong>Summary:</strong> {submission.testingSummary || "—"}</p>
            <div className="details-facts">
              <div className="fact-box"><span className="fact-label">Total</span><span className="fact-value">{submission.totalTests ?? "—"}</span></div>
              <div className="fact-box"><span className="fact-label">Passed</span><span className="fact-value">{submission.passedTests ?? "—"}</span></div>
              <div className="fact-box"><span className="fact-label">Failed</span><span className="fact-value">{submission.failedTests ?? "—"}</span></div>
              <div className="fact-box"><span className="fact-label">Blocked</span><span className="fact-value">{submission.blockedTests ?? "—"}</span></div>
            </div>
            {Array.isArray(submission.bugsFound) && submission.bugsFound.length > 0 ? (
              <div>
                <p><strong>Bugs Found:</strong></p>
                <ul className="compact-list">
                  {submission.bugsFound.map((b, idx) => (
                    <li key={b._id || idx} className="compact-list-item">
                      <span>{typeof b === "string" ? b : b.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        {type === "final-report" ? (
          <div className="stack-sm">
            <p><strong>Executive Summary:</strong> {submission.executiveSummary || "—"}</p>
            <p><strong>Problem Statement:</strong> {submission.problemStatement || "—"}</p>
            <p><strong>Solution Overview:</strong> {submission.solutionOverview || "—"}</p>
            <p><strong>Methodology:</strong> {submission.methodology || "—"}</p>
            <p><strong>Implementation:</strong> {submission.implementationDetails || "—"}</p>
            <p><strong>Outcomes &amp; Results:</strong> {submission.outcomesAndResults || "—"}</p>
          </div>
        ) : null}

        {Array.isArray(files) && files.length > 0 ? (
          <div className="details-section">
            <h3>Attachments / Evidence / Documents</h3>
            <ul className="compact-list">
              {files.map((f, i) => (
                <li key={f._id || i} className="compact-list-item">
                  <a href={f.url || f.fileUrl} target="_blank" rel="noreferrer">
                    {f.name || f.originalName || f.filename || "Attachment"}
                  </a>
                  {f.category ? <span className="tech-chip">{f.category}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Review Decision & Feedback Form */}
      <div className="card">
        <div className="card-header-row">
          <h3>Review Decision &amp; Feedback</h3>
          {type !== "prototype" ? (
            <button type="button" onClick={handleStartReview} disabled={busy} className="btn-secondary">
              <Play size={14} aria-hidden="true" /> Start Review
            </button>
          ) : null}
        </div>

        <div className="auth-form">
          {type === "prototype" ? (
            <div className="stack-sm">
              <div className="form-group">
                <label htmlFor="rev-ps">Review Summary</label>
                <input id="rev-ps" value={protoSummary} onChange={(e) => setProtoSummary(e.target.value)} />
              </div>
              <div className="form-row-two">
                <div className="form-group">
                  <label htmlFor="rev-str">Strengths</label>
                  <input id="rev-str" value={protoStrengths} onChange={(e) => setProtoStrengths(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="rev-wk">Weaknesses</label>
                  <input id="rev-wk" value={protoWeaknesses} onChange={(e) => setProtoWeaknesses(e.target.value)} />
                </div>
              </div>
              <div className="actions-row">
                <button type="button" onClick={handleSaveProtoReview} disabled={busy} className="btn-secondary">
                  Save Draft Review
                </button>
              </div>
            </div>
          ) : null}

          {type === "test-report" ? (
            <div className="four-col-grid">
              <div className="form-group">
                <label htmlFor="tr-s1">Method Score</label>
                <input id="tr-s1" type="number" value={testingMethodScore} onChange={(e) => setTestingMethodScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="tr-s2">Coverage Score</label>
                <input id="tr-s2" type="number" value={testCoverageScore} onChange={(e) => setTestCoverageScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="tr-s3">Accuracy Score</label>
                <input id="tr-s3" type="number" value={resultAccuracyScore} onChange={(e) => setResultAccuracyScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="tr-s4">Evidence Score</label>
                <input id="tr-s4" type="number" value={evidenceScore} onChange={(e) => setEvidenceScore(e.target.value)} />
              </div>
            </div>
          ) : null}

          {type === "final-report" ? (
            <div className="three-col-grid">
              <div className="form-group">
                <label htmlFor="fr-s1">Completeness *</label>
                <input id="fr-s1" type="number" value={completenessScore} onChange={(e) => setCompletenessScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="fr-s2">Technical Depth *</label>
                <input id="fr-s2" type="number" value={technicalDepthScore} onChange={(e) => setTechnicalDepthScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="fr-s3">Impact Score *</label>
                <input id="fr-s3" type="number" value={impactScore} onChange={(e) => setImpactScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="fr-s4">Documentation *</label>
                <input id="fr-s4" type="number" value={documentationScore} onChange={(e) => setDocumentationScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="fr-s5">Presentation *</label>
                <input id="fr-s5" type="number" value={presentationScore} onChange={(e) => setPresentationScore(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="fr-grd">Grade (optional)</label>
                <input id="fr-grd" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Auto-calculated if blank (A+..F)" />
              </div>
            </div>
          ) : null}

          {type === "proposal" ? (
            <div className="form-group">
              <label htmlFor="rev-sec">Proposal Section</label>
              <select
                id="rev-sec"
                value={sectionText || "general"}
                onChange={(e) => setSectionText(e.target.value)}
              >
                <option value="general">General</option>
                <option value="title">Title</option>
                <option value="description">Description</option>
                <option value="problemSummary">Problem Summary</option>
                <option value="rootCauses">Root Causes</option>
                <option value="peopleAffected">People Affected</option>
                <option value="solution">Solution</option>
                <option value="resources">Resources</option>
                <option value="budget">Budget</option>
                <option value="timeline">Timeline</option>
                <option value="beneficiaries">Beneficiaries</option>
                <option value="riskAssessment">Risk Assessment</option>
                <option value="attachments">Attachments</option>
              </select>
            </div>
          ) : type === "prototype" ? (
            <div className="form-group">
              <label htmlFor="rev-sec">Section (optional)</label>
              <input
                id="rev-sec"
                value={sectionText}
                onChange={(e) => setSectionText(e.target.value)}
                placeholder="e.g. Architecture / Demo UI"
              />
            </div>
          ) : null}

          <div className="form-group">
            <label htmlFor="rev-fb">Feedback / Reason</label>
            <textarea
              id="rev-fb"
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Provide detailed feedback, revision instructions, or rejection reason..."
            />
          </div>

          {type !== "proposal" ? (
            <div className="form-group">
              <label htmlFor="rev-sug">Suggestions / Required Changes</label>
              <input
                id="rev-sug"
                value={suggestionsText}
                onChange={(e) => setSuggestionsText(e.target.value)}
                placeholder="Optional actionable items..."
              />
            </div>
          ) : null}

          <div className="actions-row">
            <button type="button" onClick={handleApprove} disabled={busy} className="btn-primary">
              <CheckCircle2 size={15} aria-hidden="true" /> Approve
            </button>
            <button type="button" onClick={handleRequestChanges} disabled={busy} className="btn-secondary">
              <RotateCcw size={15} aria-hidden="true" /> Request Changes
            </button>
            <button type="button" onClick={handleReject} disabled={busy} className="btn-ghost">
              <XCircle size={15} aria-hidden="true" /> Reject
            </button>
            {type === "prototype" ? (
              <button type="button" onClick={handleAddProtoComment} disabled={busy} className="btn-secondary">
                <MessageSquarePlus size={15} aria-hidden="true" /> Add Comment
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Review History */}
      <div className="card">
        <h3>Review History</h3>
        {!Array.isArray(history) || history.length === 0 ? (
          <p className="muted-note">No prior review history recorded.</p>
        ) : (
          <ul className="compact-list">
            {history.map((item, i) => (
              <li key={item._id || i} className="compact-list-item">
                <div>
                  <p className="item-title">{item.status || item.decision || item.action || "Review Entry"}</p>
                  {item.feedback || item.summary || item.comment ? (
                    <p className="item-sub">{item.feedback || item.summary || item.comment}</p>
                  ) : null}
                </div>
                {item.createdAt ? (
                  <span className="item-sub">{new Date(item.createdAt).toLocaleDateString()}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
