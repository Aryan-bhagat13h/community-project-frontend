import { useEffect, useState } from "react";
import { getApiErrorMessage } from "../../api/axios";
import {
  getFinalReportEvaluation,
  listMyFinalReports,
  updateFinalReport,
} from "../../api/finalReports.api";
import { EmptyState, LoadingState } from "../StateFeedback";

export function ImpactTab({ project, onRefreshProject }) {
  const projectId = project._id || project.id;

  const [report, setReport] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [peopleBenefited, setPeopleBenefited] = useState("");
  const [communitiesImpacted, setCommunitiesImpacted] = useState("");
  const [impactSummary, setImpactSummary] = useState("");
  const [sustainabilityPlan, setSustainabilityPlan] = useState("");
  const [metrics, setMetrics] = useState("");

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
        const match = list.find(
          (r) => (typeof r.projectId === "object" ? r.projectId?._id : r.projectId) === projectId
        );
        setReport(match || null);
        if (match?.impactAssessment) {
          const ia = match.impactAssessment;
          setPeopleBenefited(ia.peopleBenefited ?? "");
          setCommunitiesImpacted(ia.communitiesImpacted ?? "");
          setImpactSummary(ia.impactSummary || "");
          setSustainabilityPlan(ia.sustainabilityPlan || "");
          setMetrics(
            typeof ia.metrics === "string"
              ? ia.metrics
              : ia.metrics
                ? JSON.stringify(ia.metrics)
                : ""
          );
        }
        if (match) {
          try {
            const evalRes = await getFinalReportEvaluation(match._id || match.id);
            if (active) setEvaluation(evalRes?.data || null);
          } catch {
            if (active) setEvaluation(null);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!report) return;
    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      await updateFinalReport(report._id || report.id, {
        impactAssessment: {
          peopleBenefited: peopleBenefited.trim(),
          communitiesImpacted: communitiesImpacted.trim(),
          impactSummary: impactSummary.trim(),
          sustainabilityPlan: sustainabilityPlan.trim(),
          metrics: metrics.trim(),
        },
      });
      setFeedback({ type: "success", message: "Impact assessment updated." });
      onRefreshProject();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update impact assessment.") });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading impact assessment..." />;

  if (!report) {
    return (
      <EmptyState
        title="No Final Report Yet"
        description="Impact assessment is part of the Final Report (POST /final-reports/projects/:projectId). Create a Final Report in the Final Report tab first."
      />
    );
  }

  return (
    <div className="stack-md">
      {feedback.message ? (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.message}
        </div>
      ) : null}

      <div className="card">
        <h2>Impact Assessment</h2>
        <form onSubmit={handleSave} className="auth-form">
          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="imp-people">People Benefited *</label>
              <input
                id="imp-people"
                value={peopleBenefited}
                onChange={(e) => setPeopleBenefited(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="imp-comm">Communities Impacted *</label>
              <input
                id="imp-comm"
                value={communitiesImpacted}
                onChange={(e) => setCommunitiesImpacted(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="imp-sum">Impact Summary *</label>
            <textarea
              id="imp-sum"
              rows={2}
              value={impactSummary}
              onChange={(e) => setImpactSummary(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="imp-sust">Sustainability Plan *</label>
            <textarea
              id="imp-sust"
              rows={2}
              value={sustainabilityPlan}
              onChange={(e) => setSustainabilityPlan(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="imp-met">Metrics *</label>
            <input
              id="imp-met"
              value={metrics}
              onChange={(e) => setMetrics(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving..." : "Save Impact Assessment"}
          </button>
        </form>
      </div>

      {evaluation ? (
        <div className="card">
          <h3>Impact &amp; Final Evaluation</h3>
          <div className="details-facts">
            {evaluation.impactScore !== undefined ? (
              <div className="fact-box">
                <span className="fact-label">Impact Score</span>
                <span className="fact-value">{evaluation.impactScore}</span>
              </div>
            ) : null}
            {evaluation.grade ? (
              <div className="fact-box">
                <span className="fact-label">Grade</span>
                <span className="fact-value">{evaluation.grade}</span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
