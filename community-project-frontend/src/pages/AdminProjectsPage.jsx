import { useCallback, useEffect, useState } from "react";
import {
  getAdminProjectDetails,
  listAdminProjects,
  setAdminProjectStatus,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const STATUS_OPTIONS = [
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
];

const FILTERS = [
  {
    name: "status",
    label: "Lifecycle Stage",
    options: STATUS_OPTIONS,
  },
  {
    name: "sortBy",
    label: "Sort By",
    options: [
      { value: "updatedAt", label: "Last Updated" },
      { value: "createdAt", label: "Created Date" },
      { value: "projectName", label: "Project Name" },
      { value: "status", label: "Stage" },
    ],
  },
];

const DETAIL_TABS = [
  { id: "overview", label: "Overview & Team" },
  { id: "proposals", label: "Proposals" },
  { id: "prototypes", label: "Prototypes" },
  { id: "test-reports", label: "Testing Reports" },
  { id: "final-reports", label: "Final Reports" },
  { id: "progress", label: "Progress Updates" },
];

export function AdminProjectsPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "", sortBy: "updatedAt" });
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [selected, setSelected] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState("overview");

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
          sortBy: filters.sortBy,
          category: categoryFilter.trim(),
          from: fromDate,
          to: toDate,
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
  }, [page, search, filters, categoryFilter, fromDate, toDate, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);
  const totalPages = pagination?.totalPages || 1;

  const openProjectInspector = async (proj) => {
    const pid = proj._id || proj.id;
    setSelected(proj);
    setNewStatus(proj.status || "draft");
    setDetailTab("overview");
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await getAdminProjectDetails(pid);
      setDetailData(res?.data || null);
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not load full project details.") });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selected || !newStatus) return;
    if (!window.confirm(`Change project status to "${newStatus}"?`)) return;
    try {
      await setAdminProjectStatus(selected._id || selected.id, newStatus, statusNote.trim());
      setFeedback({ type: "success", message: "Project status updated." });
      setStatusNote("");
      setSelected(null);
      setDetailData(null);
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update project status.") });
    }
  };

  const activeProject = detailData?.project || selected;
  const activeMentor = detailData?.mentor || selected?.mentor || null;
  const proposals = detailData?.proposals || [];
  const prototypes = detailData?.prototypes || [];
  const testReports = detailData?.testReports || [];
  const finalReports = detailData?.finalReports || [];
  const progressUpdates = detailData?.progressUpdates || [];

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Project Management</h1>
          <p className="portal-subtitle">
            Inspect every student project, its team, assigned mentor, lifecycle submissions, and status.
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
          onChange={(name, val) => {
            setPage(1);
            setFilters((prev) => ({ ...prev, [name]: val }));
          }}
          onReset={() => {
            setPage(1);
            setSearch("");
            setFilters({ status: "", sortBy: "updatedAt" });
            setCategoryFilter("");
            setFromDate("");
            setToDate("");
          }}
        />
      </div>

      <div className="toolbar-row">
        <div className="filter-item">
          <label htmlFor="proj-cat-filter" className="filter-label">Problem Category</label>
          <input
            id="proj-cat-filter"
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            placeholder="e.g. sanitation, healthcare..."
            className="filter-select"
          />
        </div>
        <div className="filter-item">
          <label htmlFor="proj-from-date" className="filter-label">Created From</label>
          <input
            id="proj-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => {
              setPage(1);
              setFromDate(e.target.value);
            }}
            className="filter-select"
          />
        </div>
        <div className="filter-item">
          <label htmlFor="proj-to-date" className="filter-label">Created To</label>
          <input
            id="proj-to-date"
            type="date"
            value={toDate}
            onChange={(e) => {
              setPage(1);
              setToDate(e.target.value);
            }}
            className="filter-select"
          />
        </div>
      </div>

      {activeProject ? (
        <div className="card stack-md">
          <div className="card-header-row">
            <div>
              <div className="badge-row">
                <StatusBadge value={activeProject.status || "draft"} labelPrefix="Stage" />
                {activeProject.problem?.category ? (
                  <span className="tech-chip">{activeProject.problem.category}</span>
                ) : null}
              </div>
              <h2 style={{ marginTop: "0.4rem" }}>
                {activeProject.projectName || activeProject.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setDetailData(null);
              }}
              className="btn-ghost"
            >
              Close
            </button>
          </div>

          <div className="workspace-tabs" role="tablist">
            {DETAIL_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={detailTab === t.id}
                onClick={() => setDetailTab(t.id)}
                className={`workspace-tab ${detailTab === t.id ? "is-active" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {detailLoading ? (
            <LoadingState message="Loading lifecycle details..." />
          ) : (
            <>
              {detailTab === "overview" && (
                <div className="stack-sm">
                  <p className="details-body">
                    {activeProject.projectDescription || activeProject.objective || "No description."}
                  </p>
                  <div className="details-facts">
                    <div className="fact-box">
                      <span className="fact-label">Problem</span>
                      <span className="fact-value">{activeProject.problem?.title || "—"}</span>
                    </div>
                    <div className="fact-box">
                      <span className="fact-label">Team</span>
                      <span className="fact-value">{activeProject.team?.name || "—"}</span>
                    </div>
                    <div className="fact-box">
                      <span className="fact-label">Team Leader</span>
                      <span className="fact-value">
                        {activeProject.team?.leader?.fullname ||
                          activeProject.team?.leader?.username ||
                          activeProject.createdBy?.fullname ||
                          "—"}
                      </span>
                    </div>
                    <div className="fact-box">
                      <span className="fact-label">Assigned Mentor</span>
                      <span className="fact-value">
                        {activeMentor?.user?.fullname ||
                          activeMentor?.user?.username ||
                          "Unassigned"}
                      </span>
                    </div>
                  </div>
                  {Array.isArray(activeProject.team?.teamMembers) &&
                  activeProject.team.teamMembers.length > 0 ? (
                    <div>
                      <p className="item-sub" style={{ marginBottom: "0.4rem" }}>
                        <strong>Team Members ({activeProject.team.teamMembers.length})</strong>
                      </p>
                      <div className="tech-list">
                        {activeProject.team.teamMembers.map((m) => (
                          <span key={m._id} className="tech-chip">
                            {m.fullname || m.username}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {detailTab === "proposals" && (
                proposals.length === 0 ? (
                  <p className="muted-note">No proposals submitted for this project.</p>
                ) : (
                  <ul className="compact-list">
                    {proposals.map((p) => (
                      <li key={p._id} className="compact-list-item">
                        <div>
                          <p className="item-title">{p.title}</p>
                          <p className="item-sub">{p.solutionDescription}</p>
                        </div>
                        <StatusBadge value={p.status} />
                      </li>
                    ))}
                  </ul>
                )
              )}

              {detailTab === "prototypes" && (
                prototypes.length === 0 ? (
                  <p className="muted-note">No prototypes submitted for this project.</p>
                ) : (
                  <ul className="compact-list">
                    {prototypes.map((p) => (
                      <li key={p._id} className="compact-list-item">
                        <div>
                          <p className="item-title">
                            {p.title} {p.version ? `(v${p.version})` : ""}
                          </p>
                          <p className="item-sub">Type: {p.type}</p>
                        </div>
                        <StatusBadge value={p.reviewStatus} />
                      </li>
                    ))}
                  </ul>
                )
              )}

              {detailTab === "test-reports" && (
                testReports.length === 0 ? (
                  <p className="muted-note">No testing reports submitted for this project.</p>
                ) : (
                  <ul className="compact-list">
                    {testReports.map((r) => (
                      <li key={r._id} className="compact-list-item">
                        <div>
                          <p className="item-title">{r.title}</p>
                          <p className="item-sub">
                            Total: {r.totalTests ?? 0} • Passed: {r.passedTests ?? 0} • Failed: {r.failedTests ?? 0}
                          </p>
                        </div>
                        <StatusBadge value={r.reviewStatus} />
                      </li>
                    ))}
                  </ul>
                )
              )}

              {detailTab === "final-reports" && (
                finalReports.length === 0 ? (
                  <p className="muted-note">No final reports submitted for this project.</p>
                ) : (
                  <ul className="compact-list">
                    {finalReports.map((r) => (
                      <li key={r._id} className="compact-list-item">
                        <div>
                          <p className="item-title">{r.title}</p>
                          <p className="item-sub">
                            {r.finalGrade ? `Grade: ${r.finalGrade} • ` : ""}
                            {r.executiveSummary || ""}
                          </p>
                        </div>
                        <StatusBadge value={r.reviewStatus} />
                      </li>
                    ))}
                  </ul>
                )
              )}

              {detailTab === "progress" && (
                progressUpdates.length === 0 ? (
                  <p className="muted-note">No progress updates posted yet.</p>
                ) : (
                  <ul className="compact-list">
                    {progressUpdates.map((u) => (
                      <li key={u._id} className="compact-list-item">
                        <div>
                          <p className="item-title">{u.title}</p>
                          <p className="item-sub">{u.description}</p>
                        </div>
                        {typeof u.percentComplete === "number" ? (
                          <span className="progress-pill">{u.percentComplete}%</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )
              )}
            </>
          )}

          <form onSubmit={handleStatusUpdate} className="toolbar-row" style={{ marginBottom: 0 }}>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="filter-select"
              required
            >
              {STATUS_OPTIONS.map((opt) => (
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
                typeof proj.problem === "object"
                  ? proj.problem?.title
                  : typeof proj.problemId === "object"
                    ? proj.problemId?.title
                    : null;
              const teamName = proj.team?.name || "—";
              const leaderName =
                proj.team?.leader?.fullname ||
                proj.team?.leader?.username ||
                proj.createdBy?.fullname ||
                "—";
              const mentorName =
                proj.mentor?.user?.fullname || proj.mentor?.user?.username || "Unassigned";
              const isAwaiting = [
                "proposal_submitted",
                "prototype_submitted",
                "testing",
                "final_report_submitted",
              ].includes(proj.status);
              return (
                <article key={pid} className="entity-card">
                  <div className="entity-card-top">
                    <StatusBadge value={proj.status || "draft"} />
                    {isAwaiting ? <span className="badge badge-warning">Awaiting Review</span> : null}
                  </div>
                  <h3 className="entity-card-title">{proj.projectName || proj.title}</h3>
                  <p className="entity-card-desc">
                    {(proj.projectDescription || proj.objective || "").slice(0, 120)}
                  </p>
                  {probTitle ? <p className="entity-card-sub">Problem: {probTitle}</p> : null}
                  <p className="entity-card-sub">
                    Team: {teamName} • Leader: {leaderName}
                  </p>
                  <p className="entity-card-sub">Mentor: {mentorName}</p>
                  <div className="actions-row">
                    <button
                      type="button"
                      onClick={() => openProjectInspector(proj)}
                      className="btn-primary"
                    >
                      Inspect Project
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
