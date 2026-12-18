import { useCallback, useEffect, useState } from "react";
import { Bookmark, CheckCircle2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  adoptProblem,
  browseStudentProblems,
  saveProblem,
} from "../api/problems.api";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const FILTERS = [
  {
    name: "severity",
    label: "Severity",
    options: [
      { value: "low", label: "Low" },
      { value: "moderate", label: "Moderate" },
      { value: "high", label: "High" },
      { value: "critical", label: "Critical" },
    ],
  },
  {
    name: "urgency",
    label: "Urgency",
    options: [
      { value: "low", label: "Low" },
      { value: "moderate", label: "Moderate" },
      { value: "urgent", label: "Urgent" },
      { value: "emergency", label: "Emergency" },
    ],
  },
  {
    name: "locationType",
    label: "Location",
    options: [
      { value: "household", label: "Household" },
      { value: "locality", label: "Locality" },
      { value: "village", label: "Village" },
      { value: "town", label: "Town" },
      { value: "city", label: "City" },
      { value: "district", label: "District" },
      { value: "state", label: "State" },
      { value: "regional", label: "Regional" },
      { value: "national", label: "National" },
      { value: "other", label: "Other" },
    ],
  },
];

export function StudentProblemsPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [filters, setFilters] = useState(() => ({
    severity: searchParams.get("severity") || "",
    urgency: searchParams.get("urgency") || "",
    locationType: searchParams.get("locationType") || "",
  }));
  const [page, setPage] = useState(1);
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return browseStudentProblems({
          page,
          limit: 9,
          search: search.trim(),
          severity: filters.severity,
          urgency: filters.urgency,
          locationType: filters.locationType,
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

  const handleSave = async (problemId) => {
    setFeedback({ type: "", message: "" });
    try {
      await saveProblem(problemId);
      setFeedback({ type: "success", message: "Problem saved." });
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not save problem.") });
    }
  };

  const handleAdopt = async (problemId) => {
    setFeedback({ type: "", message: "" });
    try {
      await adoptProblem(problemId);
      setFeedback({
        type: "success",
        message: "Problem adopted! You can now create a project for it.",
      });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not adopt problem.") });
    }
  };

  const totalPages =
    pagination?.totalPages ||
    (pagination?.total && pagination?.limit
      ? Math.ceil(pagination.total / pagination.limit)
      : 1);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Explore Problems</h1>
          <p className="portal-subtitle">
            Discover verified civic challenges to save or adopt for your team.
          </p>
        </div>
        <Link to="/student/saved-problems" className="btn-secondary-link">
          <Bookmark size={16} aria-hidden="true" />
          Saved Problems
        </Link>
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
          placeholder="Search problems..."
        />
        <FilterControls
          filters={FILTERS}
          values={filters}
          onChange={(name, value) => {
            setPage(1);
            setFilters((prev) => ({ ...prev, [name]: value }));
          }}
          onReset={() => {
            setPage(1);
            setSearch("");
            setFilters({ severity: "", urgency: "", locationType: "" });
          }}
        />
      </div>

      {loading ? (
        <LoadingState message="Loading problems..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : problems.length === 0 ? (
        <EmptyState
          title="No problems found"
          description="No problems matched your search or filters."
        />
      ) : (
        <>
          <div className="three-col-grid">
            {problems.map((prob) => {
              const pid = prob._id || prob.id;
              return (
                <article key={pid} className="entity-card">
                  <div className="badge-row">
                    {prob.verificationStatus ? (
                      <StatusBadge value={prob.verificationStatus} />
                    ) : null}
                    {prob.status ? <StatusBadge value={prob.status} /> : null}
                    {prob.severity ? (
                      <StatusBadge value={prob.severity} labelPrefix="Severity" />
                    ) : null}
                  </div>
                  <h3 className="entity-card-title">
                    <Link to={`/student/problems/${pid}`} className="entity-card-link">
                      {prob.title}
                    </Link>
                  </h3>
                  <p className="entity-card-desc">
                    {(() => {
                      const desc = Array.isArray(prob.description)
                        ? prob.description.join(" ")
                        : prob.description || "";
                      return desc.length > 120 ? `${desc.slice(0, 120)}...` : desc;
                    })()}
                  </p>
                  <div className="actions-row">
                    <Link to={`/student/problems/${pid}`} className="btn-secondary-link">
                      Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleSave(pid)}
                      className="btn-secondary"
                    >
                      <Bookmark size={14} aria-hidden="true" /> Save
                    </button>
                    {prob.isAdopted ? (
                      <button type="button" disabled className="btn-secondary">
                        <CheckCircle2 size={14} aria-hidden="true" /> Adopted
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAdopt(pid)}
                        className="btn-primary"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Adopt
                      </button>
                    )}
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
