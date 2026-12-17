import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../api/axios";
import { getCurrentMentorship } from "../api/faculty.api";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function FacultyStudentsPage() {
  const [mentorship, setMentorship] = useState(null);
  const [search, setSearch] = useState("");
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
        return getCurrentMentorship();
      })
      .then((res) => {
        if (active) setMentorship(res?.data || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load assigned students."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const members = useMemo(() => {
    const teamsList = Array.isArray(mentorship?.teams)
      ? mentorship.teams
      : mentorship?.team
        ? [mentorship.team]
        : [];
    const list = [];
    const seen = new Set();
    for (const t of teamsList) {
      const tMembers = t?.teamMembers || t?.members || [];
      for (const m of tMembers) {
        const u = m.user || m;
        const uid = String(u?._id || u?.id || "");
        const key = `${t._id || t.id}-${uid}`;
        if (uid && !seen.has(key)) {
          seen.add(key);
          list.push({ ...m, teamName: t.name, teamId: t._id || t.id });
        }
      }
    }
    return list;
  }, [mentorship]);
  const projects = Array.isArray(mentorship?.projects) ? mentorship.projects : [];

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => {
      const u = m.user || m;
      const name = (u.fullname || "").toLowerCase();
      const uname = (u.username || "").toLowerCase();
      const email = (u.email || "").toLowerCase();
      return name.includes(q) || uname.includes(q) || email.includes(q);
    });
  }, [members, search]);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">My Students</h1>
          <p className="portal-subtitle">
            Students in your mentored team and their associated projects.
          </p>
        </div>
      </div>

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search students by name, username, or email..."
        />
      </div>

      {loading ? (
        <LoadingState message="Loading assigned students..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredMembers.length === 0 ? (
        <EmptyState
          title="No assigned students"
          description="Accept a mentorship request to view your assigned student team members."
          action={
            <Link to="/faculty/mentorship" className="btn-secondary-link">
              View Mentorship Requests
            </Link>
          }
        />
      ) : (
        <div className="three-col-grid">
          {filteredMembers.map((m, idx) => {
            const u = m.user || m;
            const uid = u._id || u.id || idx;
            return (
              <article key={uid} className="entity-card">
                <div className="badge-row">
                  <StatusBadge value="verified" />
                  {m.role ? <StatusBadge value={m.role} /> : null}
                </div>
                <h3 className="entity-card-title">
                  {u.fullname || u.username || "Student"}
                </h3>
                <p className="entity-card-desc">
                  {u.username ? `@${u.username}` : ""}
                  {u.email ? ` • ${u.email}` : ""}
                </p>
                {m.teamName || mentorship?.team?.name ? (
                  <p className="entity-card-sub">Team: {m.teamName || mentorship?.team?.name}</p>
                ) : null}
                {projects.length > 0 ? (
                  <div className="actions-row">
                    {projects.slice(0, 2).map((p) => {
                      const pid = p._id || p.id;
                      return (
                        <Link
                          key={pid}
                          to={`/faculty/projects/${pid}`}
                          className="btn-secondary-link"
                        >
                          {p.projectName || p.title || "Project"}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
