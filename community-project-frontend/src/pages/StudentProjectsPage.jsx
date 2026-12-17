import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { listMyProjects } from "../api/projects.api";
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

export function StudentProjectsPage() {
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
        return listMyProjects();
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.projects || [];
        setProjects(list);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load your projects."));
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
    return projects.filter((proj) => {
      const matchesStatus = !filters.status || proj.status === filters.status;
      if (!q) return matchesStatus;
      const name = (proj.projectName || proj.title || "").toLowerCase();
      const desc = (proj.projectDescription || proj.objective || "").toLowerCase();
      return matchesStatus && (name.includes(q) || desc.includes(q));
    });
  }, [projects, search, filters.status]);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">My Projects</h1>
          <p className="portal-subtitle">
            Manage your team&apos;s projects, proposals, prototypes, testing, and final reports.
          </p>
        </div>
        <Link to="/student/projects/create" className="btn-primary-link">
          <Plus size={16} aria-hidden="true" />
          Create Project
        </Link>
      </div>

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search your projects..."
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
        <LoadingState message="Loading your projects..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create a project linked to an adopted problem and one of your teams."
          action={
            <Link to="/student/projects/create" className="btn-primary-link">
              Create Project
            </Link>
          }
        />
      ) : (
        <div className="three-col-grid">
          {filtered.map((proj) => {
            const pid = proj._id || proj.id;
            const probTitle =
              typeof proj.problemId === "object"
                ? proj.problemId?.title
                : proj.problem?.title;
            const mentor = proj.mentor || null;
            const mentorId = mentor?._id || mentor?.id;
            const mentorUser = mentor?.user || {};
            const mentorName = mentorUser.fullname || mentorUser.username || "Faculty Mentor";
            const mentorMeta = [mentor?.designation, mentor?.department, mentor?.institution]
              .filter(Boolean)
              .join(" • ");
            return (
              <article key={pid} className="entity-card">
                <div className="entity-card-top">
                  <StatusBadge value={proj.status || "draft"} />
                  {typeof proj.percentComplete === "number" ? (
                    <span className="progress-pill">{proj.percentComplete}%</span>
                  ) : null}
                </div>
                <h3 className="entity-card-title">
                  <Link to={`/student/projects/${pid}`} className="entity-card-link">
                    {proj.projectName || proj.title}
                  </Link>
                </h3>
                <p className="entity-card-desc">
                  {(proj.projectDescription || proj.objective || "").slice(0, 120)}
                </p>
                {probTitle ? (
                  <p className="entity-card-sub">Problem: {probTitle}</p>
                ) : null}

                <div className="mentor-summary-box">
                  <div className="sidebar-avatar" aria-hidden="true">
                    {mentor?.profilePhoto ? (
                      <img src={mentor.profilePhoto} alt="" className="sidebar-avatar-img" />
                    ) : (
                      (mentor ? mentorName : "M").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    {mentor ? (
                      <>
                        <div className="badge-row" style={{ alignItems: "center" }}>
                          <Link
                            to={`/student/faculty/${mentorId}`}
                            state={{ from: "/student/projects", fromLabel: "Back to My Projects" }}
                            className="item-title-link"
                          >
                            {mentorName}
                          </Link>
                          <StatusBadge
                            value={proj.mentorStatus === "accepted" ? "verified" : "pending"}
                          />
                        </div>
                        {mentorMeta ? <p className="item-sub">{mentorMeta}</p> : null}
                      </>
                    ) : (
                      <span className="muted-note">No mentor assigned</span>
                    )}
                  </div>
                </div>

                <div className="actions-row">
                  <Link to={`/student/projects/${pid}`} className="btn-primary-link">
                    Open Workspace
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
