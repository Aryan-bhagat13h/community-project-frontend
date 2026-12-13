import { useCallback, useEffect, useState } from "react";
import { listAdminProjects, setAdminProjectStatus } from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const FILTERS = [
  {
    name: "status",
    label: "Lifecycle Stage",
    options: [
      { value: "draft", label: "Draft" },
      { value: "proposal_submitted", label: "Proposal Submitted" },
      { value: "proposal_approved", label: "Proposal Approved" },
      { value: "prototype_submitted", label: "Prototype Submitted" },
      { value: "prototype_approved", label: "Prototype Approved" },
      { value: "testing", label: "Testing" },
      { value: "testing_approved", label: "Testing Approved" },
      { value: "final_report_submitted", label: "Final Report Submitted" },
      { value: "completed", label: "Completed" },
      { value: "on_hold", label: "On Hold" },
    ],
  },
];

export function AdminProjectsPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "" });
  const [page, setPage] = useState(1);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return listAdminProjects({
          page,
          limit: 9,
          search: search.trim(),
          status: filters.status,
        });
      })
      .then((res) => {
        if (!active) return;
        setProjects(res?.data?.projects || []);
        setPagination(res?.data?.pagination || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load projects."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, filters, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);
  const totalPages = pagination?.totalPages || 1;

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selected || !newStatus) return;
    if (!window.confirm(`Change project status to "${newStatus}"?`)) return;
    try {
      await setAdminProjectStatus(selected._id || selected.id, newStatus, statusNote.trim());
      setFeedback({ type: "success", message: "Project status updated." });
      setStatusNote("");
      setSelected(null);
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update project status.") });
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Project Management</h1>
          <p className="portal-subtitle">
            Monitor all platform projects, lifecycle stages, and administrative status overrides.
          </p>
        </div>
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

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search projects..."
        />
        <FilterControls
          filters={FILTERS}
          values={filters}
          onChange={(_, val) => {
            setPage(1);
            setFilters({ status: val });
          }}
          onReset={() => {
            setPage(1);
            setSearch("");
            setFilters({ status: "" });
          }}
        />
      </div>

      {selected ? (
        <div className="card stack-sm">
          <div className="card-header-row">
            <h3>{selected.projectName || selected.title}</h3>
            <button type="button" onClick={() => setSelected(null)} className="btn-ghost">
              Close
            </button>
          </div>
          <p className="details-body">{selected.projectDescription || selected.objective}</p>
          <form onSubmit={handleStatusUpdate} className="toolbar-row" style={{ marginBottom: 0 }}>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="filter-select"
              required
            >
              {FILTERS[0].options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional status note..."
              className="search-bar-input"
              style={{ maxWidth: "260px" }}
            />
            <button type="submit" className="btn-primary">
              Update Status
            </button>
          </form>
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Loading projects..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : projects.length === 0 ? (
        <EmptyState title="No projects found" description="Try adjusting your search or filter." />
      ) : (
        <>
          <div className="three-col-grid">
            {projects.map((proj) => {
              const pid = proj._id || proj.id;
              const probTitle =
                typeof proj.problemId === "object" ? proj.problemId?.title : null;
              return (
                <article key={pid} className="entity-card">
                  <div className="entity-card-top">
                    <StatusBadge value={proj.status || "draft"} />
                    {typeof proj.percentComplete === "number" ? (
                      <span className="progress-pill">{proj.percentComplete}%</span>
                    ) : null}
                  </div>
                  <h3 className="entity-card-title">{proj.projectName || proj.title}</h3>
                  <p className="entity-card-desc">
                    {(proj.projectDescription || proj.objective || "").slice(0, 120)}
                  </p>
                  {probTitle ? <p className="entity-card-sub">Problem: {probTitle}</p> : null}
                  <div className="actions-row">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(proj);
                        setNewStatus(proj.status || "draft");
                      }}
                      className="btn-secondary"
                    >
                      Manage Status
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
