import { useCallback, useEffect, useState } from "react";
import { Check, Send, Trash2 } from "lucide-react";
import { getApiErrorMessage } from "../../api/axios";
import {
  createProposal,
  deleteProposal,
  getProposalById,
  listMyProposals,
  resolveProposalSuggestion,
  resubmitProposal,
  submitProposal,
  updateProposal,
} from "../../api/proposals.api";
import { StatusBadge } from "../StatusBadge";
import { LoadingState } from "../StateFeedback";

export function ProposalTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [title, setTitle] = useState("");
  const [peopleAffected, setPeopleAffected] = useState("");
  const [solutionDescription, setSolutionDescription] = useState("");
  const [howItWorks, setHowItWorks] = useState("");
  const [problemSummary, setProblemSummary] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [resubmitNote, setResubmitNote] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return listMyProposals();
      })
      .then(async (res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.proposals || [];
        const match = list.find((p) => {
          const proj = p.project ?? p.projectId;
          const pid = typeof proj === "object" ? proj?._id || proj?.id : proj;
          return pid === projectId;
        });
        if (!match) {
          setProposal(null);
          return;
        }
        let full = match;
        try {
          const detailRes = await getProposalById(match._id || match.id);
          if (detailRes?.data) full = detailRes.data;
        } catch {
          // fallback to summary match
        }
        if (!active) return;
        setProposal(full);
        setTitle(full.title || "");
        setPeopleAffected(full.peopleAffected ?? "");
        setSolutionDescription(full.solutionDescription || "");
        setHowItWorks(full.howItWorks || "");
        setProblemSummary(full.problemSummary || "");
        setStartDate(
          full.timeline?.startDate ? String(full.timeline.startDate).slice(0, 10) : ""
        );
        setEndDate(
          full.timeline?.endDate ? String(full.timeline.endDate).slice(0, 10) : ""
        );
      })
      .catch((err) => {
        if (active) setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to load proposal.") });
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

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      const timelinePayload = {};
      if (startDate) timelinePayload.startDate = startDate;
      if (endDate) timelinePayload.endDate = endDate;

      const basePayload = {
        title: title.trim(),
        peopleAffected: Number(peopleAffected),
        solutionDescription: solutionDescription.trim(),
        howItWorks: howItWorks.trim(),
        ...(problemSummary.trim() ? { problemSummary: problemSummary.trim() } : {}),
        ...(Object.keys(timelinePayload).length > 0 ? { timeline: timelinePayload } : {}),
      };
      if (proposal) {
        await updateProposal(proposal._id || proposal.id, basePayload);
        setFeedback({ type: "success", message: "Proposal updated." });
      } else {
        await createProposal({ projectId, ...basePayload });
        setFeedback({ type: "success", message: "Draft proposal created." });
      }
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to save proposal.") });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!proposal) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await submitProposal(proposal._id || proposal.id);
      setFeedback({ type: "success", message: "Proposal submitted for faculty review!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to submit proposal.") });
    } finally {
      setBusy(false);
    }
  };

  const handleResubmit = async () => {
    if (!proposal) return;
    setBusy(true);
    setFeedback({ type: "", message: "" });
    try {
      await resubmitProposal(proposal._id || proposal.id, resubmitNote.trim());
      setFeedback({ type: "success", message: "Proposal resubmitted." });
      setResubmitNote("");
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to resubmit proposal.") });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!proposal || !window.confirm("Delete this draft proposal?")) return;
    setBusy(true);
    try {
      await deleteProposal(proposal._id || proposal.id);
      setProposal(null);
      setTitle("");
      setPeopleAffected("");
      setSolutionDescription("");
      setHowItWorks("");
      setFeedback({ type: "success", message: "Draft proposal deleted." });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to delete proposal.") });
    } finally {
      setBusy(false);
    }
  };

  const handleResolveSuggestion = async (suggestionId) => {
    try {
      await resolveProposalSuggestion(proposal._id || proposal.id, suggestionId);
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not resolve suggestion.") });
    }
  };

  if (loading) return <LoadingState message="Loading proposal..." />;

  const status = proposal?.status;
  const editable = !proposal || status === "draft" || status === "needs_revision";
  const suggestions = Array.isArray(proposal?.suggestions) ? proposal.suggestions : [];

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <div className="card-header-row">
          <h2>Solution Proposal</h2>
          {status ? <StatusBadge value={status} /> : <StatusBadge value="draft" />}
        </div>

        <form onSubmit={handleSave} className="auth-form">
          <div className="form-group">
            <label htmlFor="prop-title">Proposal Title *</label>
            <input
              id="prop-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!editable}
              placeholder="e.g. Smart Water Quality Monitoring Network"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prop-people">People Affected (Number) *</label>
            <input
              id="prop-people"
              type="number"
              min={0}
              value={peopleAffected}
              onChange={(e) => setPeopleAffected(e.target.value)}
              disabled={!editable}
              placeholder="Estimated number of people impacted (e.g. 500)"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prop-sol">Solution Description *</label>
            <textarea
              id="prop-sol"
              rows={3}
              value={solutionDescription}
              onChange={(e) => setSolutionDescription(e.target.value)}
              disabled={!editable}
              placeholder="Describe the proposed solution and how it addresses the community problem..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prop-how">How It Works *</label>
            <textarea
              id="prop-how"
              rows={3}
              value={howItWorks}
              onChange={(e) => setHowItWorks(e.target.value)}
              disabled={!editable}
              placeholder="Explain the architecture, workflow, and key steps of your solution..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prop-sum">Problem Summary</label>
            <input
              id="prop-sum"
              value={problemSummary}
              onChange={(e) => setProblemSummary(e.target.value)}
              disabled={!editable}
            />
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="prop-start">Timeline Start Date</label>
              <input
                id="prop-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={!editable}
              />
            </div>
            <div className="form-group">
              <label htmlFor="prop-end">Timeline End Date</label>
              <input
                id="prop-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={!editable}
              />
            </div>
          </div>

          {editable ? (
            <div className="actions-row">
              <button type="submit" disabled={busy} className="btn-primary">
                {busy ? "Saving..." : proposal ? "Save Changes" : "Create Draft Proposal"}
              </button>
              {proposal && status === "draft" ? (
                <>
                  <button type="button" onClick={handleSubmit} disabled={busy} className="btn-secondary">
                    <Send size={15} aria-hidden="true" /> Submit for Review
                  </button>
                  <button type="button" onClick={handleDelete} disabled={busy} className="btn-ghost">
                    <Trash2 size={15} aria-hidden="true" /> Delete Draft
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </form>

        {proposal && status === "needs_revision" ? (
          <div className="resubmit-box">
            <div className="form-group">
              <label htmlFor="prop-resubmit-note">Resubmission Note (optional)</label>
              <input
                id="prop-resubmit-note"
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="Describe what you updated..."
              />
            </div>
            <button type="button" onClick={handleResubmit} disabled={busy} className="btn-primary">
              Resubmit Proposal
            </button>
          </div>
        ) : null}
      </div>

      {proposal?.rejectionReason || suggestions.length > 0 ? (
        <div className="card">
          <h3>Faculty Feedback &amp; Suggestions</h3>
          {proposal.rejectionReason ? (
            <div className="alert alert-error">
              <strong>Rejection Reason:</strong> {proposal.rejectionReason}
            </div>
          ) : null}
          {suggestions.length > 0 ? (
            <ul className="compact-list">
              {suggestions.map((s) => {
                const sid = s._id || s.id;
                return (
                  <li key={sid} className="compact-list-item">
                    <div>
                      {s.section ? <strong>{s.section}: </strong> : null}
                      <span>{s.message}</span>
                    </div>
                    {s.isResolved ?? s.resolved ? (
                      <StatusBadge value="completed" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleResolveSuggestion(sid)}
                        className="btn-secondary"
                      >
                        <Check size={14} aria-hidden="true" /> Resolve
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
