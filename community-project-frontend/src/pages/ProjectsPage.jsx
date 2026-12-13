import { useCallback, useEffect, useMemo, useState } from "react";
import { getApiErrorMessage } from "../api/axios";
import { listAdminProjects, listMyProjects } from "../api/projects.api";
import { FilterControls } from "../components/FilterControls";
import { ProjectCard } from "../components/ProjectCard";
import { SearchBar } from "../components/SearchBar";
import { SectionHeading } from "../components/SectionHeading";
import {
  AuthRequiredState,
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

const PROJECT_FILTERS = [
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

export function ProjectsPage() {
  const { user, isAuthenticated } = useAuth();
  const role = user?.role;
  const isStudent = role === "student";
  const isAdmin = role === "admin" || role === "super_admin";
  const canBrowse = isStudent || isAdmin;

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "" });
  const [projects, setProjects] = useState([]);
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
        return isStudent
          ? listMyProjects()
          : listAdminProjects({
              search: search.trim(),
              status: filters.status,
              limit: 12,
            });
      })
      .then((res) => {
        if (!active) return;
        if (isStudent) {
          const list = Array.isArray(res?.data) ? res.data : res?.data?.projects || [];
          setProjects(list);
        } else {
          setProjects(res?.data?.projects || []);
        }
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
  }, [canBrowse, isStudent, search, filters.status, reloadTick]);

  const fetchProjects = useCallback(() => setReloadTick((t) => t + 1), []);

  const filteredProjects = useMemo(() => {
    if (!isStudent) return projects;
    return projects.filter((project) => {
      const matchesStatus = !filters.status || project.status === filters.status;
      const q = search.trim().toLowerCase();
      if (!q) return matchesStatus;
      const name = (project.projectName || project.title || "").toLowerCase();
      const desc = (
        project.projectDescription ||
        project.objective ||
        project.description ||
        ""
      ).toLowerCase();
      const techs = Array.isArray(project.technologies)
        ? project.technologies.join(" ").toLowerCase()
        : "";
      return matchesStatus && (name.includes(q) || desc.includes(q) || techs.includes(q));
    });
  }, [isStudent, projects, filters.status, search]);

  const handleReset = () => {
    setSearch("");
    setFilters({ status: "" });
  };

  return (
    <div className="page-section">
      <div className="container">
        <SectionHeading
          eyebrow="Project Showcase"
          title="Explore Projects"
          description="Student-developed solutions progressing from proposals and prototypes to validated impact."
        />

        {!canBrowse ? (
          <AuthRequiredState
            title="Authentication required to view projects"
            description="No unauthenticated public project listing endpoint is available in the SolveSphere backend API. Sign in with a student account (GET /students/projects) or admin account (GET /admin/projects)."
            isAuthenticated={isAuthenticated}
          />
        ) : (
          <>
            <div className="toolbar-row">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search projects by title or technology..."
                ariaLabel="Search projects"
              />
              <FilterControls
                filters={PROJECT_FILTERS}
                values={filters}
                onChange={(name, value) =>
                  setFilters((prev) => ({ ...prev, [name]: value }))
                }
                onReset={handleReset}
              />
            </div>

            {loading ? (
              <LoadingState message="Loading projects..." />
            ) : error ? (
              <ErrorState message={error} onRetry={fetchProjects} />
            ) : filteredProjects.length === 0 ? (
              <EmptyState
                title="No projects found"
                description="No projects matched your search or lifecycle filter."
                action={
                  <button type="button" onClick={handleReset} className="btn-secondary">
                    Reset filters
                  </button>
                }
              />
            ) : (
              <div className="three-col-grid">
                {filteredProjects.map((project) => (
                  <ProjectCard key={project._id || project.id} project={project} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
