import { useCallback, useEffect, useMemo, useState } from "react";
import { PlusCircle, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { listReporterProblems } from "../api/problems.api";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const FILTERS = [
  {
    name: "verificationStatus",
    label: "Verification",
    options: [
      { value: "pending", label: "Pending Verification" },
      { value: "verified", label: "Verified" },
      { value: "needs_revision", label: "Needs Revision" },
      { value: "rejected", label: "Rejected" },
    ],
  },
  {
    name: "category",
    label: "Category",
    options: [
      { value: "infrastructure", label: "Infrastructure" },
      { value: "water", label: "Water" },
      { value: "sanitation", label: "Sanitation" },
      { value: "environment", label: "Environment" },
      { value: "healthcare", label: "Healthcare" },
      { value: "education", label: "Education" },
      { value: "transportation", label: "Transportation" },
      { value: "energy", label: "Energy" },
      { value: "public_safety", label: "Public Safety" },
      { value: "other", label: "Other" },
    ],
  },
];

export function ReporterProblemsPage() {
  const navigate = useNavigate();
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ verificationStatus: "", category: "" });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
          setUnavailable(false);
        }
        return listReporterProblems({
          page,
          limit: 9,
          search: search.trim(),
          verificationStatus: filters.verificationStatus,
          category: filters.category,
        });
      })
      .then((res) => {
        if (!active) return;
        const raw = res?.data;
        setProblems(Array.isArray(raw) ? raw : raw?.problems || []);
        setPagination(raw?.pagination || null);
      })
      .catch((err) => {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 404 || status === 403) {
          setUnavailable(true);
        } else {
          setError(getApiErrorMessage(err, "Failed to load your submissions."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, filters, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      const matchVer =
        !filters.verificationStatus ||
        (p.verificationStatus || "pending") === filters.verificationStatus;
      const matchCat = !filters.category || p.category === filters.category;
      const matchSearch =
        !q || (p.title || "").toLowerCase().includes(q);
      return matchVer && matchCat && matchSearch;
    });
  }, [problems, search, filters]);

  const totalPages =
    pagination?.totalPages ||
    (pagination?.total && pagination?.limit
      ? Math.ceil(pagination.total / pagination.limit)
      : 1);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">My Submissions</h1>
          <p className="portal-subtitle">
            View, search, and track the verification and solution status of your reported problems.
          </p>
        </div>
        <Link to="/reporter/problems/create" className="btn-primary-link">
          <PlusCircle size={16} aria-hidden="true" />
          Submit a Problem
        </Link>
      </div>

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search by problem title..."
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
            setFilters({ verificationStatus: "", category: "" });
          }}
        />
      </div>

      {loading ? (
        <LoadingState message="Loading your submissions..." />
      ) : unavailable ? (
        <div className="card stack-md">
          <EmptyState
            title="Reporter submission list endpoint unavailable"
            description="The backend API documentation does not expose a GET /reporters/problems list endpoint. You can still track any submitted problem directly using its Problem ID via GET /problems/:problemId."
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (trackId.trim()) navigate(`/reporter/problems/${trackId.trim()}`);
            }}
            className="toolbar-row"
            style={{ marginBottom: 0, justifyContent: "center" }}
          >
            <input
              type="text"
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              placeholder="Enter Problem ID..."
              className="search-bar-input"
              style={{ maxWidth: "300px" }}
            />
            <button type="submit" className="btn-primary">
              <Search size={15} aria-hidden="true" /> Track Problem
            </button>
          </form>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No submissions found"
          description="Submit a problem or adjust your search and filter criteria."
          action={
            <Link to="/reporter/problems/create" className="btn-primary-link">
              Submit a Problem
            </Link>
          }
        />
      ) : (
        <>
          <div className="three-col-grid">
            {filtered.map((p) => {
              const pid = p._id || p.id;
              return (
                <article key={pid} className="entity-card">
                  <div className="badge-row">
                    <StatusBadge
                      value={p.verificationStatus || "pending"}
                      labelPrefix="Verification"
                    />
                    {p.status ? <StatusBadge value={p.status} /> : null}
                  </div>
                  <h3 className="entity-card-title">
                    <Link to={`/reporter/problems/${pid}`} className="entity-card-link">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="entity-card-sub">
                    {p.category || "General"} • {p.locationType || "Location"}
                  </p>
                  {p.createdAt ? (
                    <p className="entity-card-sub">
                      Submitted: {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  ) : null}
                  <div className="actions-row">
                    <Link to={`/reporter/problems/${pid}`} className="btn-secondary-link">
                      Track &amp; Manage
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
