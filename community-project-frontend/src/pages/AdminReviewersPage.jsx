import { useCallback, useEffect, useState } from "react";
import { UserCheck } from "lucide-react";
import {
  assignPrototypeReviewer,
  assignTestReportReviewer,
  listAdminPrototypes,
  listAdminTestReports,
  listAdminUsers,
  listFacultyVerifications,
  reassignPrototypeReviewer,
  reassignTestReportReviewer,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function AdminReviewersPage() {
  const [facultyUsers, setFacultyUsers] = useState([]);
  const [facultyProfiles, setFacultyProfiles] = useState([]);
  const [prototypes, setPrototypes] = useState([]);
  const [testReports, setTestReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [reloadTick, setReloadTick] = useState(0);

  const [targetType, setTargetType] = useState("prototype");
  const [targetId, setTargetId] = useState("");
  const [reviewerId, setReviewerId] = useState("");
  const [isReassign, setIsReassign] = useState(false);
  const [reason, setReason] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return Promise.allSettled([
          listAdminUsers({ role: "faculty", limit: 50 }),
          listFacultyVerifications({ limit: 50 }),
          listAdminPrototypes({ limit: 30 }),
          listAdminTestReports({ limit: 30 }),
        ]);
      })
      .then(([uRes, fRes, pRes, tRes]) => {
        if (!active) return;
        if (uRes.status === "fulfilled") setFacultyUsers(uRes.value?.data?.users || []);
        if (fRes.status === "fulfilled") setFacultyProfiles(fRes.value?.data?.profiles || []);
        if (pRes.status === "fulfilled") {
          const d = pRes.value?.data;
          setPrototypes(Array.isArray(d) ? d : d?.prototypes || []);
        }
        if (tRes.status === "fulfilled") {
          const d = tRes.value?.data;
          setTestReports(Array.isArray(d) ? d : d?.testReports || d?.reports || []);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load reviewer data."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!targetId || !reviewerId) return;
    if (isReassign && !reason.trim()) {
      setFeedback({ type: "error", message: "Reason is required when reassigning a reviewer." });
      return;
    }
    setFeedback({ type: "", message: "" });
    try {
      if (targetType === "prototype") {
        if (isReassign) {
          await reassignPrototypeReviewer(targetId, reviewerId, reason.trim());
        } else {
          await assignPrototypeReviewer(targetId, reviewerId);
        }
      } else {
        if (isReassign) {
          await reassignTestReportReviewer(targetId, reviewerId, reason.trim());
        } else {
          await assignTestReportReviewer(targetId, reviewerId);
        }
      }
      setFeedback({
        type: "success",
        message: `Reviewer ${isReassign ? "reassigned" : "assigned"} successfully.`,
      });
      setReason("");
      reload();
    } catch (err) {
      setFeedback({ type: "error", message: getApiErrorMessage(err, "Reviewer assignment failed.") });
    }
  };

  const targetList = targetType === "prototype" ? prototypes : testReports;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Reviewer Management</h1>
          <p className="portal-subtitle">
            View faculty reviewers and assign or reassign reviewers to prototypes and test reports.
          </p>
        </div>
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

      {loading ? (
        <LoadingState message="Loading reviewers and submissions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="portal-two-col">
          {/* Assign / Reassign Form */}
          <section className="card">
            <h2>
              <UserCheck size={18} aria-hidden="true" /> Assign / Reassign Reviewer
            </h2>
            <form onSubmit={handleAssign} className="auth-form">
              <div className="form-group">
                <label htmlFor="rv-type">Submission Type</label>
                <select
                  id="rv-type"
                  value={targetType}
                  onChange={(e) => {
                    setTargetType(e.target.value);
                    setTargetId("");
                  }}
                  className="filter-select"
                >
                  <option value="prototype">Prototype</option>
                  <option value="test-report">Testing Report</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="rv-target">Select Submission *</label>
                <select
                  id="rv-target"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="filter-select"
                  required
                >
                  <option value="">Choose a submission</option>
                  {targetList.map((item) => {
                    const id = item._id || item.id;
                    return (
                      <option key={id} value={id}>
                        {item.title || id} ({item.status || "pending"})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="rv-fac">Select Faculty Reviewer *</label>
                <select
                  id="rv-fac"
                  value={reviewerId}
                  onChange={(e) => setReviewerId(e.target.value)}
                  className="filter-select"
                  required
                >
                  <option value="">Choose faculty</option>
                  {facultyUsers.map((u) => {
                    const uid = u._id || u.id;
                    return (
                      <option key={uid} value={uid}>
                        {u.fullname || u.username} ({u.email})
                      </option>
                    );
                  })}
                </select>
              </div>

              <label className="meta-item">
                <input
                  type="checkbox"
                  checked={isReassign}
                  onChange={(e) => setIsReassign(e.target.checked)}
                />
                <span>Reassign existing reviewer (requires reason)</span>
              </label>

              {isReassign ? (
                <div className="form-group">
                  <label htmlFor="rv-reason">Reassignment Reason *</label>
                  <input
                    id="rv-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason for reassignment..."
                    required
                  />
                </div>
              ) : null}

              <button type="submit" className="btn-primary">
                {isReassign ? "Reassign Reviewer" : "Assign Reviewer"}
              </button>
            </form>
          </section>

          {/* Faculty List */}
          <section className="card">
            <h2>Available Faculty ({facultyUsers.length})</h2>
            {facultyUsers.length === 0 ? (
              <EmptyState title="No faculty accounts" description="" />
            ) : (
              <ul className="compact-list">
                {facultyUsers.map((u) => {
                  const uid = u._id || u.id;
                  const prof = facultyProfiles.find(
                    (p) => (p.user?._id || p.user) === uid
                  );
                  return (
                    <li key={uid} className="compact-list-item">
                      <div>
                        <p className="item-title">{u.fullname || u.username}</p>
                        <p className="item-sub">
                          {prof
                            ? [prof.designation, prof.department, prof.institution]
                                .filter(Boolean)
                                .join(" • ")
                            : u.email}
                        </p>
                      </div>
                      <StatusBadge value={prof?.verificationStatus || (u.isActive ? "verified" : "rejected")} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
