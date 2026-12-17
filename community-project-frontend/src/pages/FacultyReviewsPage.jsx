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
  { id: "proposal", label: "Proposal Reviews", typeLabel: "Proposal" },
  { id: "prototype", label: "Prototype Reviews", typeLabel: "Prototype" },
  { id: "test-report", label: "Testing Report Reviews", typeLabel: "Testing Report" },
  { id: "final-report", label: "Final Report Reviews", typeLabel: "Final Report" },
];

const PENDING_STATUSES = new Set(["submitted", "under_review"]);
const RETURNED_STATUSES = new Set(["changes_requested", "needs_revision"]);
const COMPLETED_STATUSES = new Set(["approved", "rejected"]);

function getItemStatus(item) {
  return String(item?.reviewStatus || item?.status || "submitted").toLowerCase();
}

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
        if (!active) return;
        const status = err?.response?.status;
        if (status === 404) {
          setItems([]);
        } else {
          setError(getApiErrorMessage(err, "Failed to load review queue."));
        }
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
        <div className="stack-md">
          {[
            {
              key: "pending",
              title: "Pending Reviews",
              list: items.filter((it) => PENDING_STATUSES.has(getItemStatus(it))),
            },
            {
              key: "returned",
              title: "Returned / Changes Requested",
              list: items.filter((it) => RETURNED_STATUSES.has(getItemStatus(it))),
            },
            {
              key: "completed",
              title: "Completed Reviews",
              list: items.filter((it) => COMPLETED_STATUSES.has(getItemStatus(it))),
            },
          ]
            .filter((group) => group.list.length > 0)
            .map((group) => {
              const typeLabel =
                REVIEW_TABS.find((t) => t.id === activeTab)?.typeLabel || "Submission";
              return (
                <section key={group.key} className="review-section-group">
                  <div className="card-header-row" style={{ marginBottom: "0.75rem" }}>
                    <h2>
                      {group.title}{" "}
                      <span className="badge badge-neutral">{group.list.length}</span>
                    </h2>
                  </div>
                  <div className="three-col-grid">
                    {group.list.map((item) => {
                      const id = item._id || item.id;
                      const project =
                        typeof item.projectId === "object" ? item.projectId : item.project;
                      const team = typeof item.team === "object" ? item.team : null;
                      const submitter =
                        typeof item.submittedBy === "object"
                          ? item.submittedBy
                          : typeof item.createdBy === "object"
                            ? item.createdBy
                            : null;
                      const dateVal = item.submittedAt || item.createdAt;
                      const status = getItemStatus(item);
                      const isPending = PENDING_STATUSES.has(status);
                      return (
                        <article key={id} className="entity-card">
                          <div className="badge-row">
                            <StatusBadge value={status} />
                            <span className="tech-chip">{typeLabel}</span>
                          </div>
                          <h3 className="entity-card-title">
                            {item.title || `${typeLabel} Submission`}
                          </h3>
                          {project?.projectName ? (
                            <p className="entity-card-sub">
                              Project: {project.projectName}
                            </p>
                          ) : null}
                          {(team?.name || submitter) ? (
                            <p className="entity-card-sub">
                              {[
                                team?.name ? `Team: ${team.name}` : "",
                                submitter
                                  ? `By: ${submitter.fullname || submitter.username}`
                                  : "",
                              ]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          ) : null}
                          {dateVal ? (
                            <p className="entity-card-sub">
                              Submitted: {new Date(dateVal).toLocaleDateString()}
                            </p>
                          ) : null}
                          <div className="actions-row">
                            <button
                              type="button"
                              onClick={() => openSubmission(item)}
                              className={isPending ? "btn-primary" : "btn-secondary"}
                            >
                              {isPending ? "Open for Review" : "View Review"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
      )}
    </div>
  );
}
