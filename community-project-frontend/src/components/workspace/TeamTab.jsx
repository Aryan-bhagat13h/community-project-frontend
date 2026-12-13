import { Link } from "react-router-dom";
import { StatusBadge } from "../StatusBadge";

export function TeamTab({ project }) {
  const team = typeof project.teamId === "object" ? project.teamId : project.team;
  const teamId = team?._id || team?.id || (typeof project.teamId === "string" ? project.teamId : "");
  const members = Array.isArray(team?.members) ? team.members : [];
  const leader = typeof team?.leader === "object" ? team.leader : null;

  return (
    <div className="card">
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

      {leader ? (
        <p>
          <strong>Team Leader:</strong> {leader.fullname || leader.username}
        </p>
      ) : null}

      {members.length === 0 ? (
        <p className="muted-note">
          Member list not populated in project payload. Open Manage Team to view and edit members.
        </p>
      ) : (
        <ul className="compact-list">
          {members.map((m, idx) => {
            const u = m.user || m;
            return (
              <li key={u._id || idx} className="compact-list-item">
                <div>
                  <p className="item-title">{u.fullname || u.username || "Team Member"}</p>
                  {u.email ? <p className="item-sub">{u.email}</p> : null}
                </div>
                {m.role ? <StatusBadge value={m.role} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
