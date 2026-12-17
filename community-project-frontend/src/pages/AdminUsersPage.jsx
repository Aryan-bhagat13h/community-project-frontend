import { useCallback, useEffect, useState } from "react";
import { Check, Shield, UserCheck, UserX, X } from "lucide-react";
import {
  changeAdminType,
  createAdminProfile,
  getAdminUser,
  listAdminUsers,
  listFacultyVerifications,
  listReporterVerifications,
  setAdminUserStatus,
  verifyFacultyMember,
  verifyReporterMember,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { FilterControls } from "../components/FilterControls";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";
import { useAuth } from "../context/authContext";

const USER_FILTERS = [
  {
    name: "role",
    label: "Role",
    options: [
      { value: "student", label: "Student" },
      { value: "faculty", label: "Faculty" },
      { value: "reporter", label: "Reporter" },
      { value: "admin", label: "Admin" },
      { value: "super_admin", label: "Super Admin" },
    ],
  },
  {
    name: "isActive",
    label: "Account Status",
    options: [
      { value: "true", label: "Active" },
      { value: "false", label: "Deactivated" },
    ],
  },
];

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [tab, setTab] = useState("users");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ role: "", isActive: "" });
  const [verificationFilter, setVerificationFilter] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [adminTypeInput, setAdminTypeInput] = useState("moderator");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        if (tab === "users") {
          return listAdminUsers({
            page,
            limit: 12,
            search: search.trim(),
            role: filters.role,
            isActive: filters.isActive,
          });
        }
        if (tab === "faculty") {
          return Promise.all([
            listFacultyVerifications({
              page,
              limit: 12,
              ...(verificationFilter ? { verificationStatus: verificationFilter } : {}),
            }),
            !verificationFilter
              ? listAdminUsers({ role: "faculty", limit: 50 }).catch(() => null)
              : Promise.resolve(null),
          ]).then(([verRes, usersRes]) => {
            if (!usersRes?.data?.users) return verRes;
            const existingProfiles = verRes?.data?.profiles || [];
            const linkedUserIds = new Set(
              existingProfiles
                .map((p) => p.user?._id || p.user?.id || p.user)
                .filter(Boolean)
                .map(String)
            );
            const missingFaculty = usersRes.data.users
              .filter((u) => !linkedUserIds.has(String(u._id || u.id)))
              .map((u) => ({
                _id: `user-${u._id || u.id}`,
                user: u,
                isProfileIncomplete: true,
                verificationStatus: "incomplete",
              }));
            return {
              ...verRes,
              data: {
                ...verRes.data,
                profiles: [...existingProfiles, ...missingFaculty],
              },
            };
          });
        }
        return listReporterVerifications({
          page,
          limit: 12,
          ...(verificationFilter ? { verificationStatus: verificationFilter } : {}),
        });
      })
      .then((res) => {
        if (!active) return;
        const d = res?.data;
        let list = d?.users || d?.profiles || [];
        if (tab !== "users" && verificationFilter) {
          list = list.filter((p) => {
            const status =
              p.verificationStatus || (p.isVerified ? "verified" : "pending");
            return status === verificationFilter;
          });
        }
        setItems(list);
        setPagination(d?.pagination || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load user records."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, page, search, filters, verificationFilter, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleViewUser = async (userId) => {
    setFeedback({ type: "", message: "" });
    try {
      const res = await getAdminUser(userId);
      setSelectedUserDetail(res?.data || null);
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not load user details.") });
    }
  };

  const handleToggleUserStatus = async (userId, nextActive) => {
    const label = nextActive ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${label} this user?`)) return;
    const reason = nextActive ? undefined : window.prompt("Optional deactivation reason:") || undefined;
    try {
      await setAdminUserStatus(userId, nextActive, reason);
      setFeedback({ type: "success", message: `User ${label}d successfully.` });
      reload();
      if (selectedUserDetail?.user?._id === userId) {
        handleViewUser(userId);
      }
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Failed to update user status.") });
    }
  };

  const handleVerifyProfile = async (kind, id, status) => {
    if (!window.confirm(`Mark this ${kind} profile as ${status}?`)) return;
    try {
      if (kind === "faculty") {
        await verifyFacultyMember(id, status);
      } else {
        await verifyReporterMember(id, status);
      }
      setFeedback({ type: "success", message: `${kind} verification updated to ${status}.` });
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Verification update failed.") });
    }
  };

  const handleSuperAdminPromote = async (userId) => {
    if (!window.confirm(`Create admin profile (${adminTypeInput}) for this user?`)) return;
    try {
      await createAdminProfile({ userId, adminType: adminTypeInput });
      setFeedback({ type: "success", message: "Admin profile created." });
      handleViewUser(userId);
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not create admin profile.") });
    }
  };

  const handleChangeAdminType = async (userId) => {
    if (!window.confirm(`Change admin type to ${adminTypeInput}?`)) return;
    try {
      await changeAdminType(userId, adminTypeInput);
      setFeedback({ type: "success", message: "Admin type updated." });
      handleViewUser(userId);
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Could not change admin type.") });
    }
  };

  const totalPages = pagination?.totalPages || 1;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">User Management &amp; Verifications</h1>
          <p className="portal-subtitle">
            Manage platform accounts, inspect role profiles, and verify faculty and reporters.
          </p>
        </div>
      </div>

      <div className="workspace-tabs" role="tablist">
        <button
          type="button"
          className={`workspace-tab ${tab === "users" ? "is-active" : ""}`}
          onClick={() => {
            setPage(1);
            setTab("users");
          }}
        >
          All Users
        </button>
        <button
          type="button"
          className={`workspace-tab ${tab === "faculty" ? "is-active" : ""}`}
          onClick={() => {
            setPage(1);
            setTab("faculty");
          }}
        >
          Faculty Verifications
        </button>
        <button
          type="button"
          className={`workspace-tab ${tab === "reporters" ? "is-active" : ""}`}
          onClick={() => {
            setPage(1);
            setTab("reporters");
          }}
        >
          Reporter Verifications
        </button>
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

      {tab === "users" ? (
        <div className="toolbar-row">
          <SearchBar
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Search by name, username, or email..."
          />
          <FilterControls
            filters={USER_FILTERS}
            values={filters}
            onChange={(name, val) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, [name]: val }));
            }}
            onReset={() => {
              setPage(1);
              setSearch("");
              setFilters({ role: "", isActive: "" });
            }}
          />
        </div>
      ) : (
        <div className="toolbar-row">
          <div className="filter-item">
            <label htmlFor="ver-status-filter" className="filter-label">
              Verification Status
            </label>
            <select
              id="ver-status-filter"
              value={verificationFilter}
              onChange={(e) => {
                setPage(1);
                setVerificationFilter(e.target.value);
              }}
              className="filter-select"
            >
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
              <option value="">All</option>
            </select>
          </div>
        </div>
      )}

      {selectedUserDetail?.user ? (() => {
        const du = selectedUserDetail.user;
        const dp = selectedUserDetail.profile;
        const rp = dp?.roleProfile;
        const rd = selectedUserDetail.roleDetails;
        const initial = (du.fullname || du.username || "U").charAt(0).toUpperCase();
        return (
          <div className="card stack-sm">
            <div className="card-header-row">
              <div className="profile-hero-row">
                <div className="profile-avatar-xl" aria-hidden="true">
                  {dp?.profilePhoto ? (
                    <img src={dp.profilePhoto} alt="" className="profile-avatar-img" />
                  ) : (
                    <span>{initial}</span>
                  )}
                </div>
                <div>
                  <div className="badge-row">
                    <StatusBadge value={du.role} />
                    <StatusBadge value={du.isActive ? "verified" : "rejected"} />
                  </div>
                  <h3 style={{ marginTop: "0.35rem", marginBottom: 0 }}>
                    {du.fullname || du.username}
                  </h3>
                  <p className="item-sub">
                    @{du.username} • {du.email}
                    {dp?.phone ? ` • ${dp.phone}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="btn-ghost"
              >
                Close
              </button>
            </div>

            {dp?.bio ? <p className="details-body">{dp.bio}</p> : null}

            {/* Role-specific details */}
            {du.role === "student" ? (
              <div className="stack-sm">
                <div className="details-facts">
                  <div className="fact-box">
                    <span className="fact-label">College / Department</span>
                    <span className="fact-value">
                      {[rp?.college, rp?.department].filter(Boolean).join(" • ") || "—"}
                    </span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Degree / Year</span>
                    <span className="fact-value">
                      {[rp?.degree, rp?.currentYear ? `Year ${rp.currentYear}` : ""]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Assigned Mentor</span>
                    <span className="fact-value">
                      {rd?.assignedMentor?.user?.fullname ||
                        rd?.assignedMentor?.user?.username ||
                        "Unassigned"}
                    </span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Teams / Projects</span>
                    <span className="fact-value">
                      {rd?.teams?.length ?? 0} team(s) • {rd?.projects?.length ?? 0} project(s)
                    </span>
                  </div>
                </div>
                {Array.isArray(rp?.skills) && rp.skills.length > 0 ? (
                  <div className="tech-list">
                    {rp.skills.map((s) => (
                      <span key={s} className="tech-chip">{s}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {du.role === "faculty" ? (
              <div className="stack-sm">
                <div className="details-facts">
                  <div className="fact-box">
                    <span className="fact-label">Designation &amp; Department</span>
                    <span className="fact-value">
                      {[rp?.designation, rp?.department].filter(Boolean).join(" • ") || "—"}
                    </span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Institution</span>
                    <span className="fact-value">{rp?.institution || "—"}</span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Mentorship Workload</span>
                    <span className="fact-value">
                      {rd?.activeTeamCount ?? 0} / {rd?.maxTeams ?? 5} teams ({rd?.pendingRequestsCount ?? 0} pending)
                    </span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Mentored Projects</span>
                    <span className="fact-value">{rd?.mentoredProjects?.length ?? 0}</span>
                  </div>
                </div>
                {Array.isArray(rp?.expertise) && rp.expertise.length > 0 ? (
                  <div className="tech-list">
                    {rp.expertise.map((e) => (
                      <span key={e} className="tech-chip">{e}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {du.role === "reporter" ? (
              <div className="stack-sm">
                <div className="details-facts">
                  <div className="fact-box">
                    <span className="fact-label">Reporter Type</span>
                    <span className="fact-value">{rp?.reporterType || "—"}</span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Organization</span>
                    <span className="fact-value">{rp?.organizationName || "—"}</span>
                  </div>
                  <div className="fact-box">
                    <span className="fact-label">Problems Submitted</span>
                    <span className="fact-value">{rd?.problems?.length ?? 0}</span>
                  </div>
                </div>
              </div>
            ) : null}

            {(du.role === "admin" || du.role === "super_admin") ? (
              <div className="details-facts">
                <div className="fact-box">
                  <span className="fact-label">Admin Type</span>
                  <span className="fact-value">{rp?.adminType || du.role}</span>
                </div>
                <div className="fact-box">
                  <span className="fact-label">Permissions</span>
                  <span className="fact-value">
                    {Array.isArray(rp?.permissions) && rp.permissions.length > 0
                      ? rp.permissions.join(", ")
                      : "Standard Role Permissions"}
                  </span>
                </div>
              </div>
            ) : null}

            {isSuperAdmin ? (
              <div className="toolbar-row" style={{ marginTop: "0.75rem", marginBottom: 0 }}>
                <select
                  value={adminTypeInput}
                  onChange={(e) => setAdminTypeInput(e.target.value)}
                  className="filter-select"
                >
                  <option value="moderator">moderator</option>
                  <option value="verifier">verifier</option>
                  <option value="super_admin">super_admin</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleSuperAdminPromote(du._id)}
                  className="btn-secondary"
                >
                  <Shield size={14} /> Create Admin Profile
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeAdminType(du._id)}
                  className="btn-secondary"
                >
                  Change Admin Type
                </button>
              </div>
            ) : null}
          </div>
        );
      })() : null}

      {loading ? (
        <LoadingState message="Loading records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState title="No records found" description="Try adjusting your filters." />
      ) : (
        <>
          <div className="card">
            <ul className="compact-list">
              {tab === "users"
                ? items.map((u) => {
                    const uid = u._id || u.id;
                    return (
                      <li key={uid} className="compact-list-item">
                        <div>
                          <div className="badge-row">
                            <StatusBadge value={u.role} />
                            <StatusBadge value={u.isActive ? "verified" : "rejected"} />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleViewUser(uid)}
                            className="profile-card-name-btn"
                          >
                            {u.fullname || u.username}
                          </button>
                          <p className="item-sub">
                            @{u.username} • {u.email}
                          </p>
                        </div>
                        <div className="actions-row" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            onClick={() => handleViewUser(uid)}
                            className="btn-secondary"
                          >
                            View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(uid, !u.isActive)}
                            className="btn-ghost"
                          >
                            {u.isActive ? (
                              <>
                                <UserX size={14} /> Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck size={14} /> Activate
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })
                : items.map((p) => {
                    const pid = p._id || p.id;
                    const u = p.user || {};
                    const status = p.isProfileIncomplete
                      ? "draft"
                      : p.verificationStatus || (p.isVerified ? "verified" : "pending");
                    return (
                      <li key={pid} className="compact-list-item">
                        <div>
                          <StatusBadge
                            value={status}
                            labelPrefix={p.isProfileIncomplete ? "Profile" : undefined}
                          />
                          <p className="item-title">
                            {u.fullname || u.username || p.institution || p.organizationName || pid}
                          </p>
                          <p className="item-sub">
                            {p.isProfileIncomplete
                              ? `${u.email || ""} • Faculty profile not created yet`
                              : tab === "faculty"
                                ? [p.institution, p.department, p.designation].filter(Boolean).join(" • ")
                                : [p.reporterType, p.organizationName].filter(Boolean).join(" • ")}
                          </p>
                        </div>
                        {!p.isProfileIncomplete && status === "pending" ? (
                          <div className="actions-row" style={{ marginTop: 0 }}>
                            <button
                              type="button"
                              onClick={() => handleVerifyProfile(tab === "faculty" ? "faculty" : "reporter", pid, "verified")}
                              className="btn-primary"
                            >
                              <Check size={14} /> Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyProfile(tab === "faculty" ? "faculty" : "reporter", pid, "rejected")}
                              className="btn-secondary"
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
            </ul>
          </div>

          {totalPages > 1 ? (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
