import { useCallback, useEffect, useState } from "react";
import { browseStudentProblems, listAdminProblems } from "../api/problems.api";
import { getApiErrorMessage } from "../api/axios";
import { FilterControls } from "../components/FilterControls";
import { ProblemCard } from "../components/ProblemCard";
import { SearchBar } from "../components/SearchBar";
import { SectionHeading } from "../components/SectionHeading";
import {
  AuthRequiredState,
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

const STUDENT_FILTERS = [
  {
    name: "severity",
    label: "Severity",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "critical", label: "Critical" },
    ],
  },
  {
    name: "urgency",
    label: "Urgency",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "immediate", label: "Immediate" },
    ],
  },
  {
    name: "locationType",
    label: "Location Type",
    options: [
      { value: "urban", label: "Urban" },
      { value: "rural", label: "Rural" },
      { value: "semi_urban", label: "Semi-Urban" },
      { value: "campus", label: "Campus" },
    ],
  },
];

const ADMIN_FILTERS = [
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
    label: "Status",
    options: [
      { value: "pending", label: "Pending" },
      { value: "adopted", label: "Adopted" },
      { value: "in_progress", label: "In Progress" },
      { value: "completed", label: "Completed" },
    ],
  },
];

const INITIAL_FILTERS = {
  severity: "",
  urgency: "",
  locationType: "",
  verificationStatus: "",
  status: "",
};

export function ProblemsPage() {
  const { user, isAuthenticated } = useAuth();
  const role = user?.role;
  const isStudent = role === "student";
  const isAdmin = role === "admin" || role === "super_admin";
  const canBrowse = isStudent || isAdmin;

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!canBrowse) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        const params = {
          page,
          limit: 9,
          search: search.trim(),
          ...(isStudent
            ? {
                severity: filters.severity,
                urgency: filters.urgency,
                locationType: filters.locationType,
              }
            : {
                verificationStatus: filters.verificationStatus,
                status: filters.status,
              }),
        };

        return isStudent
          ? browseStudentProblems(params)
          : listAdminProblems(params);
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
  }, [canBrowse, isStudent, page, search, filters, reloadTick]);

  const fetchProblems = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleFilterChange = (name, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleReset = () => {
    setPage(1);
    setSearch("");
    setFilters(INITIAL_FILTERS);
  };

  const totalPages =
    pagination?.totalPages ||
    (pagination?.total && pagination?.limit
      ? Math.ceil(pagination.total / pagination.limit)
      : 1);

  return (
    <div className="page-section">
      <div className="container">
        <SectionHeading
          eyebrow="Problem Repository"
          title="Explore Problems"
          description="Browse verified civic and community challenges ready for student-led innovation."
        />

        {!canBrowse ? (
          <AuthRequiredState
            title="Student or Admin account required to browse problems"
            description="In the SolveSphere backend API, problem browsing (GET /students/problems) requires an authenticated student account (or admin via GET /admin/problems). No unauthenticated public problem list endpoint is provided."
            isAuthenticated={isAuthenticated}
          />
        ) : (
          <>
            <div className="toolbar-row">
              <SearchBar
                value={search}
                onChange={(val) => {
                  setPage(1);
                  setSearch(val);
                }}
                placeholder="Search by title, description, or keywords..."
                ariaLabel="Search problems"
              />
              <FilterControls
                filters={isStudent ? STUDENT_FILTERS : ADMIN_FILTERS}
                values={filters}
                onChange={handleFilterChange}
                onReset={handleReset}
              />
            </div>

            {loading ? (
              <LoadingState message="Fetching problems from SolveSphere..." />
            ) : error ? (
              <ErrorState message={error} onRetry={fetchProblems} />
            ) : problems.length === 0 ? (
              <EmptyState
                title="No problems found"
                description="Try clearing your search query or adjusting the filters."
                action={
                  <button type="button" onClick={handleReset} className="btn-secondary">
                    Clear all filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="three-col-grid">
                  {problems.map((problem) => (
                    <ProblemCard key={problem._id || problem.id} problem={problem} />
                  ))}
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
          </>
        )}
      </div>
    </div>
  );
}
