import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  getCurrentMentorship,
  listAssignedFinalReports,
  listAssignedPrototypes,
  listAssignedTestReports,
  listFacultyProposals,
} from "../api/faculty.api";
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

export function FacultyProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return Promise.allSettled([
          getCurrentMentorship(),
          listFacultyProposals(),
          listAssignedPrototypes(),
          listAssignedTestReports(),
          listAssignedFinalReports(),
        ]);
      })
      .then(([mentRes, propRes, protoRes, testRes, finalRes]) => {
        if (!active) return;
        const map = new Map();

        const addProj = (p) => {
          if (!p || typeof p !== "object") return;
          const id = p._id || p.id;
          if (id && !map.has(id)) map.set(id, p);
        };

        if (mentRes.status === "fulfilled") {
          const list = Array.isArray(mentRes.value?.data?.projects)
            ? mentRes.value.data.projects
            : [];
          list.forEach(addProj);
        }

        const collectFrom = (res, keys) => {
          if (res.status !== "fulfilled") return;
          const raw = res.value?.data;
          const items = Array.isArray(raw)
            ? raw
            : keys.map((k) => raw?.[k]).find(Array.isArray) || [];
          items.forEach((item) => addProj(item.projectId || item.project));
        };

        collectFrom(propRes, ["proposals"]);
        collectFrom(protoRes, ["prototypes"]);
        collectFrom(testRes, ["testReports", "reports"]);
        collectFrom(finalRes, ["finalReports", "reports"]);

        setProjects(Array.from(map.values()));
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load assigned projects."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = !filters.status || p.status === filters.status;
      if (!q) return matchesStatus;
      const title = (p.projectName || p.title || "").toLowerCase();
      const desc = (p.projectDescription || p.objective || "").toLowerCase();
      return matchesStatus && (title.includes(q) || desc.includes(q));
    });
  }, [projects, search, filters.status]);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Assigned Projects</h1>
          <p className="portal-subtitle">
            Projects under your mentorship or assigned to you for review.
          </p>
        </div>
      </div>

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search projects..."
        />
        <FilterControls
          filters={FILTERS}
          values={filters}
          onChange={(_, val) => setFilters({ status: val })}
          onReset={() => {
            setSearch("");
            setFilters({ status: "" });
          }}
        />
      </div>

      {loading ? (
        <LoadingState message="Loading assigned projects..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assigned projects"
          description="Projects from your mentored team or assigned reviews will appear here."
        />
      ) : (
        <div className="three-col-grid">
          {filtered.map((proj) => {
            const pid = proj._id || proj.id;
            const prob =
              typeof proj.problemId === "object" ? proj.problemId?.title : null;
            return (
              <article key={pid} className="entity-card">
                <div className="entity-card-top">
                  <StatusBadge value={proj.status || "draft"} />
                  {typeof proj.percentComplete === "number" ? (
                    <span className="progress-pill">{proj.percentComplete}%</span>
                  ) : null}
                </div>
                <h3 className="entity-card-title">
                  <Link to={`/faculty/projects/${pid}`} className="entity-card-link">
                    {proj.projectName || proj.title}
                  </Link>
                </h3>
                <p className="entity-card-desc">
                  {(proj.projectDescription || proj.objective || "").slice(0, 120)}
                </p>
                {prob ? <p className="entity-card-sub">Problem: {prob}</p> : null}
                {proj.updatedAt ? (
                  <p className="entity-card-sub">
                    Updated: {new Date(proj.updatedAt).toLocaleDateString()}
                  </p>
                ) : null}
                <div className="actions-row">
                  <Link to={`/faculty/projects/${pid}`} className="btn-primary-link">
                    View Details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
