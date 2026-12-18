import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Bookmark,
  CheckCircle2,
  Compass,
  FolderKanban,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getTeamMentor } from "../api/mentors.api";
import { listNotifications } from "../api/notifications.api";
import { browseStudentProblems, getSavedProblems } from "../api/problems.api";
import { listMyProjects } from "../api/projects.api";
import { listMyTeams } from "../api/teams.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, LoadingState } from "../components/StateFeedback";
import { RecommendedProblemsSection } from "../components/RecommendedProblemsSection";
import { useAuth } from "../context/authContext";

export function StudentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [adoptedProblems, setAdoptedProblems] = useState([]);
  const [savedProblems, setSavedProblems] = useState([]);
  const [teams, setTeams] = useState([]);
  const [mentorInfo, setMentorInfo] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const currentUserId = user?._id || user?.id;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, adoptedRes, savedRes, teamRes, notifRes] = await Promise.allSettled([
        listMyProjects(),
        browseStudentProblems({ adopted: "true", limit: 20 }),
        getSavedProblems(),
        listMyTeams(),
        listNotifications({ limit: 5 }),
      ]);

      const projList =
        projRes.status === "fulfilled"
          ? Array.isArray(projRes.value?.data)
            ? projRes.value.data
            : projRes.value?.data?.projects || []
          : [];
      setProjects(projList);

      const adoptedList =
        adoptedRes.status === "fulfilled"
          ? Array.isArray(adoptedRes.value?.data?.problems)
            ? adoptedRes.value.data.problems
            : []
          : [];
      const myAdopted = currentUserId
        ? adoptedList.filter((p) => {
            const adopterId =
              typeof p.adoptedBy === "object" ? p.adoptedBy?._id || p.adoptedBy?.id : p.adoptedBy;
            return !adopterId || String(adopterId) === String(currentUserId);
          })
        : adoptedList;
      setAdoptedProblems(myAdopted);

      const savedList =
        savedRes.status === "fulfilled"
          ? Array.isArray(savedRes.value?.data)
            ? savedRes.value.data
            : savedRes.value?.data?.problems || savedRes.value?.data?.savedProblems || []
          : [];
      setSavedProblems(savedList);

      const teamList =
        teamRes.status === "fulfilled"
          ? Array.isArray(teamRes.value?.data)
            ? teamRes.value.data
            : teamRes.value?.data?.teams || []
          : [];
      setTeams(teamList);

      if (teamList.length > 0) {
        const firstTeamId = teamList[0]._id || teamList[0].id;
        try {
          const mentorRes = await getTeamMentor(firstTeamId);
          setMentorInfo(mentorRes?.data || null);
        } catch {
          setMentorInfo(null);
        }
      }

      if (notifRes.status === "fulfilled") {
        setNotifications(notifRes.value?.data?.notifications || []);
        setUnreadCount(notifRes.value?.data?.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
  }, [loadDashboard]);

  const activeProjects = projects.filter((p) => p.status !== "completed");
  const pendingMentorshipCount = mentorInfo?.status === "pending" ? 1 : 0;

  if (loading) {
    return <LoadingState message="Loading your student workspace..." />;
  }

  return (
    <div className="portal-page">
      <div className="studio-hero">
        <div>
          <span className="editorial-index editorial-index-dark">01 // INNOVATION STUDIO</span>
          <h1 className="portal-title">
            Welcome back, {user?.fullname || user?.username}
          </h1>
          <p className="portal-subtitle">
            Your active projects, adopted community challenges, team hub, and mentorship status.
          </p>
          <div className="studio-hero-pills">
            <span className="studio-pill">
              <strong>{activeProjects.length}</strong> Active Projects
            </span>
            <span className="studio-pill">
              <strong>{adoptedProblems.length}</strong> Adopted Challenges
            </span>
            <span className="studio-pill">
              Mentor:{" "}
              <strong>
                {mentorInfo?.mentor
                  ? mentorInfo.mentor?.fullname ||
                    mentorInfo.mentor?.user?.fullname ||
                    "Assigned"
                  : mentorInfo?.status || "Unassigned"}
              </strong>
            </span>
          </div>
        </div>

        <div className="portal-header-actions">
          <Link to="/student/problems" className="btn-secondary-link">
            <Compass size={16} aria-hidden="true" />
            Explore Problems
          </Link>
          <Link to="/student/projects/create" className="btn-primary-link">
            <Plus size={16} aria-hidden="true" />
            Create Project
          </Link>
        </div>
      </div>

      {/* Studio Telemetry Strip */}
      <div className="telemetry-strip">
        <div className="telemetry-cell">
          <span className="telemetry-val">{adoptedProblems.length}</span>
          <span className="telemetry-lbl">Adopted Problems</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{activeProjects.length}</span>
          <span className="telemetry-lbl">Active Projects</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{pendingMentorshipCount}</span>
          <span className="telemetry-lbl">Pending Mentorship</span>
        </div>
        <div className="telemetry-cell">
          <span className="telemetry-val">{savedProblems.length}</span>
          <span className="telemetry-lbl">Saved Problems</span>
        </div>
      </div>

      {/* AI-Powered Problem Recommendations */}
      <RecommendedProblemsSection onProblemAdopted={loadDashboard} />

      <div className="workspace-bento">
        <div className="bento-col">
        {/* Recent Projects / Activity */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <FolderKanban size={18} aria-hidden="true" /> My Projects
            </h2>
            <Link to="/student/projects" className="inline-link">
              View all
            </Link>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Adopt a problem and create your first project to get started."
              action={
                <Link to="/student/projects/create" className="btn-primary-link">
                  Create Project
                </Link>
              }
            />
          ) : (
            <ul className="compact-list">
              {projects.slice(0, 4).map((proj) => {
                const pid = proj._id || proj.id;
                return (
                  <li key={pid} className="compact-list-item">
                    <div>
                      <Link to={`/student/projects/${pid}`} className="item-title-link">
                        {proj.projectName || proj.title}
                      </Link>
                      <p className="item-sub">
                        Updated{" "}
                        {proj.updatedAt
                          ? new Date(proj.updatedAt).toLocaleDateString()
                          : "recently"}
                      </p>
                    </div>
                    <StatusBadge value={proj.status || "draft"} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* My Adopted Problems */}
        <section className="card card-accent-cyan">
          <div className="card-header-row">
            <h2>
              <CheckCircle2 size={18} aria-hidden="true" /> My Adopted Problems
            </h2>
            <Link to="/student/problems" className="inline-link">
              Explore more
            </Link>
          </div>
          {adoptedProblems.length === 0 ? (
            <EmptyState
              title="No adopted problems yet"
              description="Explore verified problems and adopt one to start building a project."
              action={
                <Link to="/student/problems" className="btn-secondary-link">
                  Explore Problems
                </Link>
              }
            />
          ) : (
            <ul className="compact-list">
              {adoptedProblems.slice(0, 5).map((prob) => {
                const probId = prob._id || prob.id;
                return (
                  <li key={probId} className="compact-list-item">
                    <div>
                      <Link to={`/student/problems/${probId}`} className="item-title-link">
                        {prob.title || "Adopted Problem"}
                      </Link>
                      {prob.severity ? (
                        <div className="badge-row" style={{ marginTop: "0.25rem" }}>
                          <StatusBadge value={prob.severity} />
                        </div>
                      ) : null}
                    </div>
                    <Link
                      to={`/student/projects/create?problemId=${probId}`}
                      className="btn-secondary-link"
                    >
                      Create Project
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        </div>

        <div className="bento-col">
        {/* Team & Mentorship */}
        <section className="card card-accent-violet">
          <div className="card-header-row">
            <h2>
              <Users size={18} aria-hidden="true" /> Teams &amp; Mentorship
            </h2>
            <Link to="/student/team" className="inline-link">
              Manage teams
            </Link>
          </div>

          {teams.length === 0 ? (
            <EmptyState
              title="No team yet"
              description="Create a team or request to join an existing team."
              action={
                <Link to="/student/team" className="btn-secondary-link">
                  Create or Join Team
                </Link>
              }
            />
          ) : (
            <div className="stack-sm">
              {teams.slice(0, 3).map((team) => {
                const tid = team._id || team.id;
                return (
                  <div key={tid} className="compact-list-item">
                    <div>
                      <Link to={`/student/team/${tid}`} className="item-title-link">
                        {team.name}
                      </Link>
                      <p className="item-sub">
                        {Array.isArray(team.teamMembers || team.members)
                          ? (team.teamMembers || team.members).length
                          : 1}{" "}
                        member(s)
                      </p>
                    </div>
                    <Link to={`/student/team/${tid}`} className="btn-secondary-link">
                      Open
                    </Link>
                  </div>
                );
              })}

              <div className="mentor-summary-box">
                <Sparkles size={16} aria-hidden="true" />
                <span>
                  Mentor Status:{" "}
                  <strong>
                    {mentorInfo?.mentor
                      ? mentorInfo.mentor?.fullname ||
                        mentorInfo.mentor?.user?.fullname ||
                        "Assigned"
                      : mentorInfo?.status || "No mentor assigned"}
                  </strong>
                </span>
                <Link to="/student/mentorship" className="inline-link">
                  Mentorship
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Saved Problems */}
        <section className="card">
          <div className="card-header-row">
            <h2>
              <Bookmark size={18} aria-hidden="true" /> Saved Problems
            </h2>
            <Link to="/student/saved-problems" className="inline-link">
              View all
            </Link>
          </div>
          {savedProblems.length === 0 ? (
            <EmptyState
              title="No saved problems"
              description="Bookmark problems while exploring to review them later."
              action={
                <Link to="/student/problems" className="btn-secondary-link">
                  Explore Problems
                </Link>
              }
            />
          ) : (
            <ul className="compact-list">
              {savedProblems.slice(0, 4).map((entry) => {
                const prob =
                  entry.problem ||
                  (typeof entry.problemId === "object" ? entry.problemId : null) ||
                  entry;
                const probId = prob._id || prob.id;
                return (
                  <li key={probId} className="compact-list-item">
                    <Link to={`/student/problems/${probId}`} className="item-title-link">
                      {prob.title || "Saved Problem"}
                    </Link>
                    {prob.severity ? <StatusBadge value={prob.severity} /> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent Notifications */}
        <section className="card card-glass-dark">
          <div className="card-header-row">
            <h2>
              <Bell size={18} aria-hidden="true" /> Recent Notifications
              {unreadCount > 0 ? (
                <span className="badge badge-accent">{unreadCount} unread</span>
              ) : null}
            </h2>
            <Link to="/student/notifications" className="inline-link">
              View all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Updates on mentorship, proposals, and reviews will appear here."
            />
          ) : (
            <ul className="compact-list">
              {notifications.map((notif) => (
                <li
                  key={notif._id || notif.id}
                  className={`compact-list-item ${notif.isRead ? "" : "is-unread"}`}
                >
                  <div>
                    <p className="item-title">{notif.title || notif.message}</p>
                    {notif.title && notif.message ? (
                      <p className="item-sub">{notif.message}</p>
                    ) : null}
                  </div>
                  {!notif.isRead ? <StatusBadge value="pending" labelPrefix="" /> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}
