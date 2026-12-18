import { useCallback, useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { autoVerifyPendingAdminProblems, listAdminProblems } from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const FILTERS = [
  {
    name: "verificationStatus",
    label: "Verification",
    options: [
      { value: "pending", label: "Pending" },
      { value: "verified", label: "Verified" },
      { value: "needs_revision", label: "Needs Revision" },
      { value: "rejected", label: "Rejected" },
    ],
  },
  {
    name: "status",
    label: "Lifecycle Status",
    options: [
      { value: "pending", label: "Pending" },
      { value: "adopted", label: "Adopted" },
      { value: "in_progress", label: "In Progress" },
      { value: "completed", label: "Completed" },
    ],
  },
];

export function AdminProblemsPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ verificationStatus: "", status: "" });
  const [page, setPage] = useState(1);
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiFeedback, setAiFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return listAdminProblems({
          page,
          limit: 9,
          search: search.trim(),
          verificationStatus: filters.verificationStatus,
          status: filters.status,
        });
      })
      .then((res) => {
        if (!active) return;
        setProblems(res?.data?.problems || []);
        setPagination(res?.data?.pagination || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load problems."));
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

  const handleBatchAutoVerify = async () => {
    if (aiBusy) return;
    setAiBusy(true);
    setAiFeedback({ type: "", message: "" });
    try {
      const res = await autoVerifyPendingAdminProblems(10);
      const count = res?.data?.processed ?? 0;
      setAiFeedback({
        type: "success",
        message:
          count > 0
            ? `AI processed ${count} pending problem(s).`
            : "No pending problems needed AI verification.",
      });
      reload();
    } catch (err) {
      setAiFeedback({
        type: "error",
        message: getApiErrorMessage(err, "AI auto-verification failed."),
      });
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Problem Management</h1>
          <p className="portal-subtitle">
            Review submitted problems, verify or reject entries, and assign severity and urgency.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={handleBatchAutoVerify}
          disabled={aiBusy}
        >
          <Sparkles size={15} aria-hidden="true" />
          {aiBusy ? "AI Verifying..." : "AI Auto-Verify Pending"}
        </button>
      </div>

      {aiFeedback.message ? (
        <div
          className={`alert ${
            aiFeedback.type === "success" ? "alert-success" : "alert-error"
          }`}
          style={{ marginBottom: "1rem" }}
        >
          {aiFeedback.message}
        </div>
      ) : null}

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search problems..."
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
            setFilters({ verificationStatus: "", status: "" });
          }}
        />
      </div>

      {loading ? (
        <LoadingState message="Loading submitted problems..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : problems.length === 0 ? (
        <EmptyState title="No problems found" description="Try adjusting your filters." />
      ) : (
        <>
          <div className="three-col-grid">
            {problems.map((p) => {
              const pid = p._id || p.id;
              return (
                <article key={pid} className="entity-card">
                  <div className="badge-row">
                    <StatusBadge
                      value={p.verificationStatus || "pending"}
                      labelPrefix="Verification"
                    />
                    {p.severity ? (
                      <StatusBadge value={p.severity} labelPrefix="Severity" />
                    ) : null}
                  </div>
                  <h3 className="entity-card-title">
                    <Link to={`/admin/problems/${pid}`} className="entity-card-link">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="entity-card-desc">
                    {(p.description || "").slice(0, 120)}
                  </p>
                  <p className="entity-card-sub">
                    {p.category || "General"} • {p.locationType || "Location"}
                  </p>
                  <div className="actions-row">
                    <Link to={`/admin/problems/${pid}`} className="btn-primary-link">
                      Verify &amp; Manage
                    </Link>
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
