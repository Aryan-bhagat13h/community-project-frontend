import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Compass,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { checkHealth } from "../api/auth.api";
import { getApiErrorMessage } from "../api/axios";
import { browseStudentProblems, listAdminProblems } from "../api/problems.api";
import {
  getAdminPlatformStats,
  listAdminProjects,
  listMyProjects,
} from "../api/projects.api";
import { CTASection } from "../components/CTASection";
import { FilterControls } from "../components/FilterControls";
import { ProblemCard } from "../components/ProblemCard";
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

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Discover",
    description: "Find real-world problems submitted by communities and verified on the platform.",
    icon: Compass,
  },
  {
    step: "02",
    title: "Collaborate",
    description: "Connect with student teams and faculty mentors aligned with your skills.",
    icon: Users,
  },
  {
    step: "03",
    title: "Innovate",
    description: "Develop structured proposals, working prototypes, and technical solutions.",
    icon: Lightbulb,
  },
  {
    step: "04",
    title: "Impact",
    description: "Test, validate, and document measurable change through impact assessments.",
    icon: FlaskConical,
  },
];

const AUDIENCE_CARDS = [
  {
    title: "Students & Innovators",
    description: "Discover challenges and develop solutions.",
    detail:
      "Form teams, adopt verified civic problems, build prototypes under mentorship, and ship real-world impact.",
    icon: GraduationCap,
  },
  {
    title: "Faculty & Mentors",
    description: "Guide students and review innovation.",
    detail:
      "Mentor student teams, evaluate proposals, review prototypes and test reports, and score final outcomes.",
    icon: Sparkles,
  },
  {
    title: "Citizens & Organizations",
    description: "Submit real-world problems and track progress.",
    detail:
      "Report local civic challenges with location and impact context and follow solution progress transparently.",
    icon: Building2,
  },
];

const LIFECYCLE_STAGES = [
  "Problem Submission",
  "Verification",
  "Adoption",
  "Proposal",
  "Prototype",
  "Testing",
  "Final Report",
  "Impact Assessment",
];

const FEATURED_PROBLEM_FILTERS = [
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
    name: "locationType",
    label: "Location",
    options: [
      { value: "urban", label: "Urban" },
      { value: "rural", label: "Rural" },
      { value: "semi_urban", label: "Semi-Urban" },
      { value: "campus", label: "Campus" },
    ],
  },
];

export function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const role = user?.role;
  const isStudent = role === "student";
  const isAdmin = role === "admin" || role === "super_admin";

  const [healthStatus, setHealthStatus] = useState("checking");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ severity: "", locationType: "" });
  const [problems, setProblems] = useState([]);
  const [problemsLoading, setProblemsLoading] = useState(false);
  const [problemsError, setProblemsError] = useState("");

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState("");

  const [problemsReloadTick, setProblemsReloadTick] = useState(0);
  const [projectsReloadTick, setProjectsReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then(() => {
        if (active) setHealthStatus("healthy");
      })
      .catch(() => {
        if (active) setHealthStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setStatsLoading(true);
        return getAdminPlatformStats();
      })
      .then((res) => {
        if (active) setStats(res?.data || null);
      })
      .catch(() => {
        if (active) setStats(null);
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!isStudent && !isAdmin) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setProblemsLoading(true);
          setProblemsError("");
        }
        const params = {
          limit: 3,
          search: search.trim(),
          severity: filters.severity,
          locationType: filters.locationType,
        };
        return isStudent
          ? browseStudentProblems(params)
          : listAdminProblems(params);
      })
      .then((res) => {
        if (active) setProblems(res?.data?.problems || []);
      })
      .catch((err) => {
        if (active) {
          setProblemsError(getApiErrorMessage(err, "Could not load featured problems."));
        }
      })
      .finally(() => {
        if (active) setProblemsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isStudent, isAdmin, search, filters, problemsReloadTick]);

  useEffect(() => {
    if (!isStudent && !isAdmin) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setProjectsLoading(true);
          setProjectsError("");
        }
        return isStudent ? listMyProjects() : listAdminProjects({ limit: 3 });
      })
      .then((res) => {
        if (!active) return;
        if (isStudent) {
          const list = Array.isArray(res?.data) ? res.data : res?.data?.projects || [];
          setProjects(list.slice(0, 3));
        } else {
          setProjects(res?.data?.projects || []);
        }
      })
      .catch((err) => {
        if (active) {
          setProjectsError(getApiErrorMessage(err, "Could not load featured projects."));
        }
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isStudent, isAdmin, projectsReloadTick]);

  const fetchProblems = useCallback(() => setProblemsReloadTick((t) => t + 1), []);
  const fetchProjects = useCallback(() => setProjectsReloadTick((t) => t + 1), []);

  const statItems = [
    {
      label: "Problems Submitted",
      value: stats?.totalProblems ?? stats?.problemsSubmitted ?? null,
    },
    {
      label: "Verified Problems",
      value: stats?.verifiedProblems ?? null,
    },
    {
      label: "Active Projects",
      value: stats?.activeProjects ?? stats?.totalProjects ?? null,
    },
    {
      label: "Solutions Developed",
      value: stats?.completedProjects ?? stats?.solutionsDeveloped ?? null,
    },
  ];

  const submitProblemTarget = isAuthenticated ? "/reporter/problems/create" : "/login";

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-pill">
              <span className={`dot dot-${healthStatus}`} aria-hidden="true" />
              SolveSphere Research &amp; Civic Innovation Lab
            </span>
            <h1 className="hero-title">
              Real Problems. Brilliant Minds. Meaningful Solutions.
            </h1>
            <p className="hero-subtitle">
              SolveSphere connects communities facing real-world challenges with students,
              innovators, researchers and mentors who turn ideas into meaningful solutions.
            </p>
            <div className="hero-actions">
              <Link to="/problems" className="btn-primary-link">
                Explore Problems
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to={submitProblemTarget} className="btn-secondary-link">
                Submit a Problem
              </Link>
            </div>
          </div>

          <div className="constellation-box" aria-hidden="true">
            <svg
              viewBox="0 0 420 300"
              className="constellation-svg"
              role="img"
              aria-label="SolveSphere connected innovation graph"
            >
              <defs>
                <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle cx="210" cy="150" r="95" fill="url(#hubGlow)" />
              <circle cx="210" cy="150" r="112" fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="4 4" />
              <circle cx="210" cy="150" r="68" fill="none" stroke="rgba(165,180,252,0.14)" />

              {/* Connection hairlines */}
              <line x1="210" y1="150" x2="78" y2="62" stroke="rgba(165,180,252,0.35)" strokeWidth="1.2" />
              <line x1="210" y1="150" x2="342" y2="62" stroke="rgba(165,180,252,0.35)" strokeWidth="1.2" />
              <line x1="210" y1="150" x2="78" y2="238" stroke="rgba(165,180,252,0.35)" strokeWidth="1.2" />
              <line x1="210" y1="150" x2="342" y2="238" stroke="rgba(165,180,252,0.35)" strokeWidth="1.2" />

              {/* Central SolveSphere Hub */}
              <circle cx="210" cy="150" r="36" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="1.5" />
              <text x="210" y="147" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                SOLVE
              </text>
              <text x="210" y="160" textAnchor="middle" fill="#e0e7ff" fontSize="10" fontWeight="600">
                SPHERE
              </text>

              {/* Node 01: Civic Problem */}
              <rect x="18" y="34" width="120" height="44" rx="10" fill="#111a2e" stroke="rgba(255,255,255,0.16)" />
              <text x="30" y="52" fill="#a5b4fc" fontSize="9" fontWeight="600">01 / INTAKE</text>
              <text x="30" y="67" fill="#f8fafc" fontSize="11" fontWeight="600">Civic Problem</text>

              {/* Node 02: Research & Proposal */}
              <rect x="282" y="34" width="120" height="44" rx="10" fill="#111a2e" stroke="rgba(255,255,255,0.16)" />
              <text x="294" y="52" fill="#a5b4fc" fontSize="9" fontWeight="600">02 / MENTOR</text>
              <text x="294" y="67" fill="#f8fafc" fontSize="11" fontWeight="600">Proposal</text>

              {/* Node 03: Prototype */}
              <rect x="18" y="220" width="120" height="44" rx="10" fill="#111a2e" stroke="rgba(255,255,255,0.16)" />
              <text x="30" y="238" fill="#c4b5fd" fontSize="9" fontWeight="600">03 / BUILD</text>
              <text x="30" y="253" fill="#f8fafc" fontSize="11" fontWeight="600">Prototype</text>

              {/* Node 04: Validation & Impact */}
              <rect x="282" y="220" width="120" height="44" rx="10" fill="#111a2e" stroke="rgba(129,140,248,0.45)" />
              <text x="294" y="238" fill="#86efac" fontSize="9" fontWeight="600">04 / VERIFIED</text>
              <text x="294" y="253" fill="#f8fafc" fontSize="11" fontWeight="600">Field Impact</text>
            </svg>
            <div className="constellation-caption">
              <span>8-Stage Verified Lifecycle</span>
              <span>Community → Studio → Field</span>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Telemetry Strip */}
      <section className="section-block section-muted">
        <div className="container">
          <div className="telemetry-strip">
            {statItems.map((item) => (
              <div key={item.label} className="telemetry-cell">
                <span className="telemetry-val">
                  {statsLoading ? "..." : item.value !== null ? item.value : "—"}
                </span>
                <span className="telemetry-lbl">{item.label}</span>
              </div>
            ))}
          </div>
          {!isAdmin ? (
            <p className="stats-note">
              Live platform-wide counts require administrator access (
              <code>GET /admin/dashboard/stats</code>).
            </p>
          ) : null}
        </div>
      </section>

      {/* How SolveSphere Works — Asymmetric Editorial Split */}
      <section className="section-block">
        <div className="container workflow-split">
          <div className="workflow-manifesto">
            <span className="editorial-index">01 // THE PIPELINE</span>
            <SectionHeading
              eyebrow="Methodology"
              title="From Civic Friction to Validated Impact"
              description="Every challenge on SolveSphere moves through a structured, mentor-guided research and engineering pipeline."
            />
          </div>
          <div className="workflow-rail">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="workflow-step-row">
                  <div className="workflow-step-head">
                    <span className="workflow-step-num">{item.step}</span>
                    <Icon size={17} aria-hidden="true" style={{ color: "var(--accent-indigo)" }} />
                    <h3>{item.title}</h3>
                  </div>
                  <p>{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Problems */}
      <section className="section-block section-muted">
        <div className="container">
          <div className="section-header-row">
            <SectionHeading
              eyebrow="Repository"
              title="Featured Problems"
              description="Explore challenges reported by communities and verified for student adoption."
            />
            <Link to="/problems" className="btn-secondary-link">
              View All Problems
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {isStudent || isAdmin ? (
            <>
              <div className="toolbar-row">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search problems by keyword..."
                  ariaLabel="Search featured problems"
                />
                <FilterControls
                  filters={FEATURED_PROBLEM_FILTERS}
                  values={filters}
                  onChange={(name, value) =>
                    setFilters((prev) => ({ ...prev, [name]: value }))
                  }
                  onReset={() => {
                    setSearch("");
                    setFilters({ severity: "", locationType: "" });
                  }}
                />
              </div>

              {problemsLoading ? (
                <LoadingState message="Loading featured problems..." />
              ) : problemsError ? (
                <ErrorState message={problemsError} onRetry={fetchProblems} />
              ) : problems.length === 0 ? (
                <EmptyState
                  title="No matching problems"
                  description="No problems matched your current search or filters."
                />
              ) : (
                <div className="three-col-grid">
                  {problems.map((problem) => (
                    <ProblemCard key={problem._id || problem.id} problem={problem} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <AuthRequiredState
              title="Sign in as a Student to browse live problems"
              description="The backend problem repository (GET /students/problems) requires an authenticated student or admin session. No public problem list endpoint is exposed."
              isAuthenticated={isAuthenticated}
            />
          )}
        </div>
      </section>

      {/* Featured Projects */}
      <section className="section-block">
        <div className="container">
          <div className="section-header-row">
            <SectionHeading
              eyebrow="Solutions"
              title="Featured Projects"
              description="Active student-led initiatives turning verified problems into working prototypes."
            />
            <Link to="/projects" className="btn-secondary-link">
              Explore Projects
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {isStudent || isAdmin ? (
            projectsLoading ? (
              <LoadingState message="Loading projects..." />
            ) : projectsError ? (
              <ErrorState message={projectsError} onRetry={fetchProjects} />
            ) : projects.length === 0 ? (
              <EmptyState
                title="No projects available yet"
                description="Once teams adopt problems and create projects, they will appear here."
              />
            ) : (
              <div className="three-col-grid">
                {projects.map((project) => (
                  <ProjectCard key={project._id || project.id} project={project} />
                ))}
              </div>
            )
          ) : (
            <AuthRequiredState
              title="Sign in to view active projects"
              description="Public project listing is not exposed by the backend. Sign in with a student or admin account to view accessible projects."
              isAuthenticated={isAuthenticated}
            />
          )}
        </div>
      </section>

      {/* Who Is SolveSphere For? — Asymmetric Bento */}
      <section className="section-block section-muted">
        <div className="container">
          <span className="editorial-index">04 // ECOSYSTEM</span>
          <SectionHeading
            eyebrow="Stakeholders"
            title="Built for Every Innovator in the Loop"
            description="Distinct workspaces for student builders, faculty mentors, and community reporters."
          />
          <div className="stakeholder-bento">
            {(() => {
              const primary = AUDIENCE_CARDS[0];
              const PrimaryIcon = primary.icon;
              return (
                <div className="stakeholder-feature">
                  <div>
                    <span className="feature-icon-wrap">
                      <PrimaryIcon size={20} aria-hidden="true" />
                    </span>
                    <h3>{primary.title}</h3>
                    <p className="audience-lead">{primary.description}</p>
                    <p className="audience-detail">{primary.detail}</p>
                  </div>
                  <div>
                    <Link to="/problems" className="btn-primary-link">
                      Explore Open Challenges <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })()}
            <div className="stakeholder-stack">
              {AUDIENCE_CARDS.slice(1).map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="audience-card">
                    <span className="feature-icon-wrap">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <h3>{card.title}</h3>
                    <p className="audience-lead">{card.description}</p>
                    <p className="audience-detail">{card.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Project Lifecycle */}
      <section className="section-block">
        <div className="container">
          <SectionHeading
            eyebrow="End-to-End"
            title="Project Lifecycle"
            description="Every project follows a transparent, milestone-driven progression from intake to impact."
          />
          <ol className="lifecycle-track">
            {LIFECYCLE_STAGES.map((stage, index) => (
              <li key={stage} className="lifecycle-step">
                <span className="lifecycle-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="lifecycle-name">{stage}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section-block">
        <div className="container">
          <CTASection
            title="Have a problem worth solving?"
            description="Your challenge could become someone's next great innovation."
            primaryAction={{
              label: "Submit a Problem",
              to: submitProblemTarget,
            }}
            secondaryAction={{
              label: "Explore Solutions",
              to: "/projects",
            }}
          />
        </div>
      </section>
    </div>
  );
}
