import { useCallback, useEffect, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  findMentorsForTeam,
  getMentorProfile,
  requestMentor,
} from "../api/mentors.api";
import { listMyTeams } from "../api/teams.api";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function FindFacultyPage() {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [mentors, setMentors] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    listMyTeams()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.teams || [];
        setTeams(list);
        if (list.length > 0) {
          setSelectedTeamId((prev) => prev || list[0]._id || list[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, "Failed to load teams."));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedTeamId) return;
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        setLoading(true);
        setError("");
        setSelectedMentor(null);
      }
      const trimmed = search.trim();
      findMentorsForTeam(selectedTeamId, {
        limit: 30,
        ...(trimmed ? { search: trimmed } : {}),
      })
        .then((res) => {
          if (!active) return;
          const d = res?.data;
          const list = Array.isArray(d)
            ? d
            : d?.mentors || d?.faculty || d?.results || [];
          setMentors(list);
        })
        .catch((err) => {
          if (active) setError(getApiErrorMessage(err, "Failed to find mentors."));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search.trim() ? 300 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedTeamId, search, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const filteredMentors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mentors;
    return mentors.filter((item) => {
      const m = item.faculty || item;
      const u = m.user || m.userId || m;
      const fields = [
        u.fullname,
        u.username,
        u.email,
        m.department,
        m.institution,
        m.designation,
        ...(Array.isArray(m.expertise) ? m.expertise : []),
        ...(Array.isArray(m.mentorshipAreas) ? m.mentorshipAreas : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return fields.includes(q);
    });
  }, [mentors, search]);

  const handleViewDetails = async (facultyId) => {
    try {
      const res = await getMentorProfile(facultyId);
      setSelectedMentor(res?.data || null);
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not load faculty profile.") });
    }
  };

  const handleRequestMentor = async (facultyId) => {
    setFeedback({ type: "", message: "" });
    try {
      await requestMentor(selectedTeamId, facultyId);
      setFeedback({ type: "success", message: "Mentorship request sent!" });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not send request.") });
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Find Faculty Mentors</h1>
          <p className="portal-subtitle">
            Discover faculty mentors matched to your team via{" "}
            <code>GET /students/teams/:teamId/mentors</code>.
          </p>
        </div>
        {teams.length > 0 ? (
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="filter-select"
            aria-label="Select team for mentor matching"
          >
            {teams.map((t) => {
              const tid = t._id || t.id;
              return (
                <option key={tid} value={tid}>
                  {t.name}
                </option>
              );
            })}
          </select>
        ) : null}
      </div>

      {feedback.message ? (
        <div
          className={`alert ${
            feedback.type === "success" ? "alert-success" : "alert-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="toolbar-row">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Filter by name, department, or expertise..."
        />
      </div>

      {teams.length === 0 ? (
        <EmptyState
          title="Create a team first"
          description="Faculty mentor discovery in the API is scoped to a team (GET /students/teams/:teamId/mentors)."
        />
      ) : loading ? (
        <LoadingState message="Finding matching faculty mentors..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredMentors.length === 0 ? (
        <EmptyState
          title="No mentors found"
          description="No faculty mentors matched your team or search criteria."
        />
      ) : (
        <div className="three-col-grid">
          {filteredMentors.map((item) => {
            const mentor = item.faculty || item;
            const u = mentor.user || mentor.userId || mentor;
            const fid =
              mentor._id ||
              mentor.id ||
              mentor.facultyId ||
              u?._id ||
              u?.id;
            const expertise = Array.isArray(mentor.expertise) ? mentor.expertise : [];
            return (
              <article key={fid} className="entity-card">
                <div className="badge-row">
                  {mentor.isAvailableForMentoring !== undefined ? (
                    <StatusBadge
                      value={mentor.isAvailableForMentoring ? "verified" : "on_hold"}
                    />
                  ) : null}
                </div>
                <h3 className="entity-card-title">{u.fullname || u.username || "Faculty"}</h3>
                <p className="entity-card-desc">
                  {[mentor.designation, mentor.department, mentor.institution]
                    .filter(Boolean)
                    .join(" • ") || "Faculty Mentor"}
                </p>
                {expertise.length > 0 ? (
                  <div className="tech-list">
                    {expertise.slice(0, 4).map((e) => (
                      <span key={e} className="tech-chip">
                        {e}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="actions-row">
                  <button
                    type="button"
                    onClick={() => handleViewDetails(fid)}
                    className="btn-secondary"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestMentor(fid)}
                    className="btn-primary"
                  >
                    <Send size={14} aria-hidden="true" /> Request
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedMentor ? (
        <div className="card">
          <div className="card-header-row">
            <h3>
              {selectedMentor.user?.fullname || selectedMentor.fullname || "Mentor Profile"}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedMentor(null)}
              className="btn-ghost"
            >
              Close
            </button>
          </div>
          <p>
            <strong>Institution:</strong> {selectedMentor.institution || "—"}
          </p>
          <p>
            <strong>Department:</strong> {selectedMentor.department || "—"}
          </p>
          <p>
            <strong>Designation:</strong> {selectedMentor.designation || "—"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
