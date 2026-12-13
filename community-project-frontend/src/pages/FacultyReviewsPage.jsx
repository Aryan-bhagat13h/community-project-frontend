import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "../api/axios";
import {
  getFacultyFinalReport,
  getFacultyProposal,
  getFacultyPrototype,
  getFacultyPrototypeReviews,
  getFacultyTestReport,
  getFacultyTestReportHistory,
  listAssignedFinalReports,
  listAssignedPrototypes,
  listAssignedTestReports,
  listFacultyProposals,
} from "../api/faculty.api";
import { ReviewInterface } from "../components/ReviewInterface";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const REVIEW_TABS = [
  { id: "proposal", label: "Proposal Reviews" },
  { id: "prototype", label: "Prototype Reviews" },
  { id: "test-report", label: "Testing Report Reviews" },
  { id: "final-report", label: "Final Report Reviews" },
];

function extractList(data, keys) {
  if (Array.isArray(data)) return data;
  for (const k of keys) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
}

export function FacultyReviewsPage() {
  const [activeTab, setActiveTab] = useState("proposal");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [selected, setSelected] = useState(null);
  const [selectedHistory, setSelectedHistory] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
          setSelected(null);
        }
        if (activeTab === "proposal") return listFacultyProposals();
        if (activeTab === "prototype") return listAssignedPrototypes();
        if (activeTab === "test-report") return listAssignedTestReports();
        return listAssignedFinalReports();
      })
      .then((res) => {
        if (!active) return;
        const list = extractList(res?.data, [
          "proposals",
          "prototypes",
          "testReports",
          "finalReports",
          "reports",
        ]);
        setItems(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load review queue."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const openSubmission = async (item) => {
    const id = item._id || item.id;
    setDetailLoading(true);
    setError("");
    try {
      if (activeTab === "proposal") {
        const res = await getFacultyProposal(id);
        const detail = res?.data?.proposal || res?.data || item;
        setSelected(detail);
        setSelectedHistory(detail.reviewHistory || detail.statusHistory || []);
      } else if (activeTab === "prototype") {
        const [detailRes, histRes] = await Promise.allSettled([
          getFacultyPrototype(id),
          getFacultyPrototypeReviews(id),
        ]);
        const detail =
          detailRes.status === "fulfilled"
            ? detailRes.value?.data?.prototype || detailRes.value?.data || item
            : item;
        const hist =
          histRes.status === "fulfilled"
            ? extractList(histRes.value?.data, ["reviews", "history"])
            : [];
        setSelected(detail);
        setSelectedHistory(hist);
      } else if (activeTab === "test-report") {
        const [detailRes, histRes] = await Promise.allSettled([
          getFacultyTestReport(id),
          getFacultyTestReportHistory(id),
        ]);
        const detail =
          detailRes.status === "fulfilled"
            ? detailRes.value?.data?.report || detailRes.value?.data || item
            : item;
        const hist =
          histRes.status === "fulfilled"
            ? extractList(histRes.value?.data, ["reviews", "history"])
            : detailRes.status === "fulfilled"
              ? detailRes.value?.data?.reviews || []
              : [];
        setSelected(detail);
        setSelectedHistory(hist);
      } else {
        const res = await getFacultyFinalReport(id);
        setSelected(res?.data?.report || res?.data || item);
        setSelectedHistory(res?.data?.evaluations || []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to open submission."));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Review Center</h1>
          <p className="portal-subtitle">
            Evaluate proposals, prototypes, testing reports, and final reports assigned to you.
          </p>
        </div>
      </div>

      <div className="workspace-tabs" role="tablist" aria-label="Review Categories">
        {REVIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`workspace-tab ${activeTab === tab.id ? "is-active" : ""}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {detailLoading ? (
        <LoadingState message="Loading submission details..." />
      ) : selected ? (
        <ReviewInterface
          type={activeTab}
          submission={selected}
          history={selectedHistory}
          onActionComplete={reload}
          onClose={() => setSelected(null)}
        />
      ) : loading ? (
        <LoadingState message="Loading submissions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No submissions in this queue"
          description="Assigned submissions for this stage will appear here once teams submit them."
        />
      ) : (
        <div className="three-col-grid">
          {items.map((item) => {
            const id = item._id || item.id;
            const project =
              typeof item.projectId === "object" ? item.projectId : item.project;
            return (
              <article key={id} className="entity-card">
                <div className="badge-row">
                  <StatusBadge value={item.reviewStatus || item.status || "submitted"} />
                </div>
                <h3 className="entity-card-title">{item.title || "Submission"}</h3>
                {project?.projectName ? (
                  <p className="entity-card-sub">Project: {project.projectName}</p>
                ) : null}
                {item.createdAt ? (
                  <p className="entity-card-sub">
                    Submitted: {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                ) : null}
                <div className="actions-row">
                  <button
                    type="button"
                    onClick={() => openSubmission(item)}
                    className="btn-primary"
                  >
                    Open for Review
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
