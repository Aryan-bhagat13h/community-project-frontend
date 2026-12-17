import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTeamMentor } from "../../api/mentors.api";
import { EmptyState, LoadingState } from "../StateFeedback";
import { ProfileCard } from "../ProfileCard";

export function TeamTab({ project }) {
  const projectId = project._id || project.id;
  const team = typeof project.teamId === "object" ? project.teamId : project.team;
  const teamId =
    team?._id || team?.id || (typeof project.teamId === "string" ? project.teamId : "");
  const members = Array.isArray(team?.teamMembers)
    ? team.teamMembers
    : Array.isArray(team?.members)
      ? team.members
      : [];
  const leaderObj = typeof team?.leader === "object" ? team.leader : null;
  const leaderId = String(leaderObj?._id || leaderObj?.id || team?.leader || "");
  const createdById = String(
    (typeof project.createdBy === "object" ? project.createdBy?._id : project.createdBy) || ""
  );

  const [mentorState, setMentorState] = useState({ loading: Boolean(teamId), status: "none", mentor: null });

  useEffect(() => {
    if (!teamId) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setMentorState((prev) => ({ ...prev, loading: true }));
        return getTeamMentor(teamId);
      })
      .then((res) => {
        if (!active) return;
        setMentorState({
          loading: false,
          status: res?.data?.status || "none",
          mentor: res?.data?.mentor || null,
        });
      })
      .catch(() => {
        if (active) setMentorState({ loading: false, status: "none", mentor: null });
      });
    return () => {
      active = false;
    };
  }, [teamId]);

  const mentor = mentorState.mentor;
  const mentorId = mentor?._id || mentor?.id;
  const mentorUser = mentor?.user || {};
  const workspacePath = `/student/projects/${projectId}`;

  return (
    <div className="stack-md">
      {/* Assigned Mentor Section */}
      <section className="card card-accent-violet">
        <div className="card-header-row">
          <div>
            <h2>Assigned Faculty Mentor</h2>
            <p className="muted-note">
              Academic guide overseeing proposals, prototypes, testing, and final evaluation.
            </p>
          </div>
          <Link to="/student/mentorship" className="btn-secondary-link">
            Mentorship Details
          </Link>
        </div>

        {mentorState.loading ? (
          <LoadingState message="Loading assigned mentor..." />
        ) : !mentor ? (
          <EmptyState
            title="No mentor assigned yet"
            description="Find a faculty mentor aligned with your project's domain and send a mentorship request."
            action={
              <Link to="/student/faculty" className="btn-primary-link">
                Find Faculty Mentor
              </Link>
            }
          />
        ) : (
          <ProfileCard
            variant="mentor"
            name={mentorUser.fullname || mentorUser.username || "Faculty Mentor"}
            subtitle={[mentor.designation, mentor.department, mentor.institution]
              .filter(Boolean)
              .join(" • ") || "Faculty Mentor"}
            bio={mentor.bio}
            photo={mentor.profilePhoto}
            to={mentorId ? `/student/faculty/${mentorId}` : undefined}
            linkState={{ from: workspacePath, fromLabel: "Back to Project Workspace" }}
            badges={[
              {
                label: mentorState.status === "accepted" ? "Assigned Mentor" : "Pending Acceptance",
                tone: mentorState.status === "accepted" ? "success" : "warning",
              },
            ]}
            chips={
              Array.isArray(mentor.mentorshipAreas) && mentor.mentorshipAreas.length > 0
                ? mentor.mentorshipAreas
                : mentor.expertise || []
            }
            actions={
              mentorId ? (
                <Link
                  to={`/student/faculty/${mentorId}`}
                  state={{ from: workspacePath, fromLabel: "Back to Project Workspace" }}
                  className="btn-secondary-link"
                >
                  View Profile
                </Link>
              ) : null
            }
          />
        )}
      </section>

      {/* Team Members Section */}
      <section className="card">
        <div className="card-header-row">
          <div>
            <h2>Project Team: {team?.name || "Team"}</h2>
            {team?.description ? <p className="muted-note">{team.description}</p> : null}
          </div>
          {teamId ? (
            <Link to={`/student/team/${teamId}`} className="btn-primary-link">
              Manage Team
            </Link>
          ) : null}
        </div>

        {members.length === 0 ? (
          <EmptyState
            title="No team members listed"
            description="Open Manage Team to invite teammates or inspect membership."
            action={
              teamId ? (
                <Link to={`/student/team/${teamId}`} className="btn-secondary-link">
                  Open Team
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="stack-sm">
            {members.map((m, idx) => {
              const u = m.user || m;
              const uid = u._id || u.id || (typeof u === "string" ? u : "");
              const isLeader = Boolean(leaderId && uid && String(uid) === leaderId);
              const isCreator = Boolean(createdById && uid && String(uid) === createdById);
              const projectRole = m.role || (isLeader ? "Team Leader" : isCreator ? "Project Lead" : "Team Member");
              const badges = [
                ...(isLeader ? [{ label: "Team Leader", tone: "accent" }] : []),
                ...(!isLeader ? [{ label: projectRole, tone: "neutral" }] : []),
              ];
              return (
                <ProfileCard
                  key={uid || idx}
                  name={u.fullname || u.username || "Team Member"}
                  subtitle={[u.username ? `@${u.username}` : "", u.email].filter(Boolean).join(" • ")}
                  bio={u.bio || m.bio}
                  photo={u.profilePhoto || m.profilePhoto}
                  to={uid ? `/student/students/${uid}` : undefined}
                  linkState={{ from: workspacePath, fromLabel: "Back to Project Workspace" }}
                  badges={badges}
                  chips={u.skills || m.skills || []}
                  actions={
                    uid ? (
                      <Link
                        to={`/student/students/${uid}`}
                        state={{ from: workspacePath, fromLabel: "Back to Project Workspace" }}
                        className="btn-secondary-link"
                      >
                        View Profile
                      </Link>
                    ) : null
                  }
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
