import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import {
  getCurrentMentorship,
  getFacultyProjectProgress,
  listAssignedFinalReports,
  listAssignedPrototypes,
  listAssignedTestReports,
  listFacultyProposals,
} from "../api/faculty.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "proposals", label: "Proposals" },
  { id: "prototypes", label: "Prototypes" },
  { id: "test-reports", label: "Testing Reports" },
  { id: "final-reports", label: "Final Report" },
  { id: "progress", label: "Progress & Activity" },
];

function matchProject(item, projectId) {
  const proj = item?.project ?? item?.projectId;
  const pid = typeof proj === "object" ? proj?._id || proj?.id : proj;
  return pid === projectId;
}

export function FacultyProjectDetailsPage() {
  const { id: projectId } = useParams();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [project, setProject] = useState(null);
  const [team, setTeam] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [prototypes, setPrototypes] = useState([]);
  const [testReports, setTestReports] = useState([]);
  const [finalReports, setFinalReports] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return Promise.allSettled([
          getFacultyProjectProgress(projectId),
          getCurrentMentorship(),
          listFacultyProposals(),
          listAssignedPrototypes(),
          listAssignedTestReports(),
          listAssignedFinalReports(),
        ]);
      })
      .then(([progRes, mentRes, propRes, protoRes, testRes, finalRes]) => {
        if (!active) return;

        let foundProject = null;
        if (progRes.status === "fulfilled") {
          setProgressData(progRes.value?.data || null);
          foundProject = progRes.value?.data?.project || null;
        }
        if (mentRes.status === "fulfilled") {
          setTeam(mentRes.value?.data?.team || null);
          const mProjs = mentRes.value?.data?.projects || [];
          const match = mProjs.find((p) => (p._id || p.id) === projectId);
          if (match) foundProject = { ...foundProject, ...match };
        }
        setProject(foundProject);

        const filterList = (res, keys) => {
          if (res.status !== "fulfilled") return [];
          const raw = res.value?.data;
          const items = Array.isArray(raw)
            ? raw
            : keys.map((k) => raw?.[k]).find(Array.isArray) || [];
          return items.filter((item) => matchProject(item, projectId));
        };

        setProposals(filterList(propRes, ["proposals"]));
        setPrototypes(filterList(protoRes, ["prototypes"]));
        setTestReports(filterList(testRes, ["testReports", "reports"]));
        setFinalReports(filterList(finalRes, ["finalReports", "reports"]));

        if (progRes.status === "rejected" && !foundProject) {
          setError(
            getApiErrorMessage(
              progRes.reason,
              "Unable to load project details. Ensure you are authorized for this project."
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);
  const updates = Array.isArray(progressData?.updates) ? progressData.updates : [];
  const teamMemberList = team?.teamMembers || team?.members;
  const members = Array.isArray(teamMemberList) ? teamMemberList : [];

  return (
    <div className="portal-page">
      <Link to="/faculty/projects" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Assigned Projects
      </Link>

      {loading ? (
        <LoadingState message="Loading project details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <div className="portal-page-header">
            <div>
              <div className="badge-row">
                <StatusBadge value={project?.status || "draft"} labelPrefix="Stage" />
                {typeof progressData?.latestPercentComplete === "number" ? (
                  <span className="progress-pill">
                    {progressData.latestPercentComplete}% complete
                  </span>
                ) : null}
              </div>
              <h1 className="portal-title">
                {project?.projectName || project?.title || "Mentored Project"}
              </h1>
            </div>
            <Link to="/faculty/reviews" className="btn-primary-link">
              Open Review Center
            </Link>
          </div>

          <div className="workspace-tabs" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`workspace-tab ${activeTab === tab.id ? "is-active" : ""}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "overview" && (
            <div className="stack-md">
              <div className="card">
                <h2>Project Overview</h2>
                <p className="details-body">
                  {project?.projectDescription || project?.objective || "No description."}
                </p>
                {project?.expectedSolution ? (
                  <div className="details-section">
                    <h3>Expected Solution</h3>
                    <p className="details-body">{project.expectedSolution}</p>
                  </div>
                ) : null}
              </div>

              <div className="card">
                <h3>Team Members ({team?.name || "Team"})</h3>
                {members.length === 0 ? (
                  <p className="muted-note">No team members listed.</p>
                ) : (
                  <ul className="compact-list">
                    {members.map((m, i) => {
                      const u = m.user || m;
                      return (
                        <li key={u._id || i} className="compact-list-item">
                          <span>{u.fullname || u.username || "Member"}</span>
                          {m.role ? <StatusBadge value={m.role} /> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === "proposals" && (
            <div className="card">
              <h2>Proposals</h2>
              {proposals.length === 0 ? (
                <EmptyState title="No proposals for this project" description="" />
              ) : (
                <ul className="compact-list">
                  {proposals.map((p) => (
                    <li key={p._id || p.id} className="compact-list-item">
                      <div>
                        <p className="item-title">{p.title}</p>
                        <p className="item-sub">{p.solutionDescription}</p>
                      </div>
                      <StatusBadge value={p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "prototypes" && (
            <div className="card">
              <h2>Prototypes</h2>
              {prototypes.length === 0 ? (
                <EmptyState title="No prototypes for this project" description="" />
              ) : (
                <ul className="compact-list">
                  {prototypes.map((p) => (
                    <li key={p._id || p.id} className="compact-list-item">
                      <div>
                        <p className="item-title">{p.title}</p>
                        <p className="item-sub">{p.description}</p>
                      </div>
                      <StatusBadge value={p.reviewStatus || p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "test-reports" && (
            <div className="card">
              <h2>Testing Reports</h2>
              {testReports.length === 0 ? (
                <EmptyState title="No test reports for this project" description="" />
              ) : (
                <ul className="compact-list">
                  {testReports.map((r) => (
                    <li key={r._id || r.id} className="compact-list-item">
                      <div>
                        <p className="item-title">{r.title}</p>
                        {r.testingSummary ? <p className="item-sub">{r.testingSummary}</p> : null}
                        <p className="item-sub">
                          Total: {r.totalTests ?? 0} • Passed: {r.passedTests ?? 0} • Failed: {r.failedTests ?? 0} • Blocked: {r.blockedTests ?? 0}
                        </p>
                      </div>
                      <StatusBadge value={r.reviewStatus || r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "final-reports" && (
            <div className="card">
              <h2>Final Reports</h2>
              {finalReports.length === 0 ? (
                <EmptyState title="No final report for this project" description="" />
              ) : (
                <ul className="compact-list">
                  {finalReports.map((r) => (
                    <li key={r._id || r.id} className="compact-list-item">
                      <div>
                        <p className="item-title">{r.title}</p>
                        <p className="item-sub">{r.executiveSummary}</p>
                      </div>
                      <StatusBadge value={r.reviewStatus || r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "progress" && (
            <div className="card">
              <h2>Progress &amp; Activity</h2>
              {updates.length === 0 ? (
                <EmptyState title="No progress updates yet" description="" />
              ) : (
                <ul className="compact-list">
                  {updates.map((u, i) => (
                    <li key={u._id || i} className="compact-list-item">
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
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
