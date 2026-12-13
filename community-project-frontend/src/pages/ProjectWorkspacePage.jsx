import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { getStudentProjectById } from "../api/projects.api";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateFeedback";
import { ActivityTab } from "../components/workspace/ActivityTab";
import { FinalReportTab } from "../components/workspace/FinalReportTab";
import { ImpactTab } from "../components/workspace/ImpactTab";
import { OverviewTab } from "../components/workspace/OverviewTab";
import { ProposalTab } from "../components/workspace/ProposalTab";
import { PrototypeTab } from "../components/workspace/PrototypeTab";
import { TeamTab } from "../components/workspace/TeamTab";
import { TestingTab } from "../components/workspace/TestingTab";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "proposal", label: "Proposal" },
  { id: "team", label: "Team" },
  { id: "prototype", label: "Prototype" },
  { id: "testing", label: "Testing" },
  { id: "final-report", label: "Final Report" },
  { id: "impact", label: "Impact" },
  { id: "activity", label: "Activity" },
];

export function ProjectWorkspacePage() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("overview");
  const [project, setProject] = useState(null);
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
        return getStudentProjectById(id);
      })
      .then((res) => {
        if (active) setProject(res?.data?.project || res?.data || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load project workspace."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  return (
    <div className="portal-page">
      <Link to="/student/projects" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Projects
      </Link>

      {loading ? (
        <LoadingState message="Loading project workspace..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : project ? (
        <>
          <div className="portal-page-header">
            <div>
              <div className="badge-row">
                <StatusBadge value={project.status || "draft"} labelPrefix="Stage" />
              </div>
              <h1 className="portal-title">{project.projectName || project.title}</h1>
            </div>
          </div>

          <div className="workspace-tabs" role="tablist" aria-label="Project Workspace Sections">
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

          <div className="workspace-panel">
            {activeTab === "overview" && (
              <OverviewTab project={project} onRefresh={reload} />
            )}
            {activeTab === "proposal" && (
              <ProposalTab project={project} onRefreshProject={reload} />
            )}
            {activeTab === "team" && <TeamTab project={project} />}
            {activeTab === "prototype" && (
              <PrototypeTab project={project} onRefreshProject={reload} />
            )}
            {activeTab === "testing" && (
              <TestingTab project={project} onRefreshProject={reload} />
            )}
            {activeTab === "final-report" && (
              <FinalReportTab project={project} onRefreshProject={reload} />
            )}
            {activeTab === "impact" && (
              <ImpactTab project={project} onRefreshProject={reload} />
            )}
            {activeTab === "activity" && (
              <ActivityTab project={project} onRefreshProject={reload} />
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
