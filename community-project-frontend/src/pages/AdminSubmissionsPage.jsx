import { useCallback, useEffect, useState } from "react";
import { Flag, RotateCcw, Trash2 } from "lucide-react";
import {
  flagAdminPrototype,
  getAdminPrototype,
  getAdminTestReport,
  listAdminProposals,
  listAdminPrototypes,
  listAdminTestReports,
  removeAdminPrototype,
  restoreAdminPrototype,
  searchAdminPrototypes,
  unflagAdminPrototype,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const TABS = [
  { id: "proposals", label: "Proposals" },
  { id: "prototypes", label: "Prototypes" },
  { id: "test-reports", label: "Testing Reports" },
  { id: "final-reports", label: "Final Reports" },
];

export function AdminSubmissionsPage() {
  const [tab, setTab] = useState("proposals");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [detail, setDetail] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (tab === "final-reports") {
      Promise.resolve().then(() => {
        setLoading(false);
        setItems([]);
      });
      return;
    }
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
          setDetail(null);
        }
        if (tab === "proposals") {
          return listAdminProposals({ page, limit: 12, status: statusFilter });
        }
        if (tab === "prototypes") {
          return search.trim()
            ? searchAdminPrototypes({ q: search.trim(), page, limit: 12 })
            : listAdminPrototypes({ page, limit: 12 });
        }
        return listAdminTestReports({ page, limit: 12, status: statusFilter });
      })
      .then((res) => {
        if (!active) return;
        const d = res?.data;
        const list = Array.isArray(d)
          ? d
          : d?.proposals || d?.prototypes || d?.testReports || d?.reports || [];
        setItems(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load submissions."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, page, search, statusFilter, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleOpenDetail = async (item) => {
    const id = item._id || item.id;
    try {
      if (tab === "prototypes") {
        const res = await getAdminPrototype(id);
        setDetail(res?.data?.prototype || res?.data || item);
      } else if (tab === "test-reports") {
        const res = await getAdminTestReport(id);
        setDetail(res?.data?.report || res?.data || item);
      } else {
        setDetail(item);
      }
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not load details.") });
    }
  };

  const handleProtoAction = async (id, action) => {
    let reason = "";
    if (action === "flag" || action === "remove") {
      reason = window.prompt(`Enter reason to ${action} this prototype:`) || "";
      if (!reason.trim()) return;
    }
    try {
      if (action === "flag") await flagAdminPrototype(id, reason.trim());
      if (action === "unflag") await unflagAdminPrototype(id);
      if (action === "remove") await removeAdminPrototype(id, reason.trim());
      if (action === "restore") await restoreAdminPrototype(id);
      setFeedback({ type: "success", message: `Prototype ${action} action completed.` });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, `Failed to ${action} prototype.`) });
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Submission Management</h1>
          <p className="portal-subtitle">
            Monitor proposals, prototypes, and testing reports across the platform.
          </p>
        </div>
      </div>

      <div className="workspace-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`workspace-tab ${tab === t.id ? "is-active" : ""}`}
            onClick={() => {
              setPage(1);
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {tab === "final-reports" ? (
        <EmptyState
          title="Admin Final Reports list endpoint unavailable"
          description="The provided SolveSphere API Reference does not expose a GET /admin/final-reports endpoint. Final report reviews are handled by assigned faculty via GET /faculty/final-reports."
        />
      ) : (
        <>
          <div className="toolbar-row">
            {tab === "prototypes" ? (
              <SearchBar
                value={search}
                onChange={(val) => {
                  setPage(1);
                  setSearch(val);
                }}
                placeholder="Search prototypes..."
              />
            ) : (
              <select
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(e.target.value);
                }}
                className="filter-select"
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="changes_requested">Changes Requested</option>
                <option value="rejected">Rejected</option>
              </select>
            )}
          </div>

          {detail ? (
            <div className="card stack-sm">
              <div className="card-header-row">
                <h3>{detail.title || "Submission Details"}</h3>
                <button type="button" onClick={() => setDetail(null)} className="btn-ghost">
                  Close
                </button>
              </div>
              <StatusBadge value={detail.status || "submitted"} />
              <p className="details-body">
                {detail.description || detail.solutionDescription || detail.testingSummary || "—"}
              </p>
            </div>
          ) : null}

          {loading ? (
            <LoadingState message="Loading submissions..." />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : items.length === 0 ? (
            <EmptyState title="No submissions found" description="No records matched your criteria." />
          ) : (
            <div className="three-col-grid">
              {items.map((item) => {
                const id = item._id || item.id;
                const proj = typeof item.projectId === "object" ? item.projectId : item.project;
                return (
                  <article key={id} className="entity-card">
                    <div className="badge-row">
                      <StatusBadge value={item.status || "submitted"} />
                      {item.isFlagged ? <StatusBadge value="rejected" labelPrefix="Flagged" /> : null}
                    </div>
                    <h3 className="entity-card-title">{item.title || "Submission"}</h3>
                    {proj?.projectName ? (
                      <p className="entity-card-sub">Project: {proj.projectName}</p>
                    ) : null}
                    <div className="actions-row">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(item)}
                        className="btn-secondary"
                      >
                        Details
                      </button>
                      {tab === "prototypes" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleProtoAction(id, item.isFlagged ? "unflag" : "flag")}
                            className="btn-ghost"
                          >
                            <Flag size={14} /> {item.isFlagged ? "Unflag" : "Flag"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProtoAction(id, item.isDeleted ? "restore" : "remove")}
                            className="btn-ghost"
                          >
                            {item.isDeleted ? <RotateCcw size={14} /> : <Trash2 size={14} />}
                            {item.isDeleted ? "Restore" : "Remove"}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
