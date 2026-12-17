import { useCallback, useEffect, useState } from "react";
import {
  getAdminAnalytics,
  getAdminPrototypeStats,
  getAdminStats,
  getAdminTestReportStats,
} from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

function BarBreakdown({ title, entries }) {
  if (!entries || entries.length === 0) {
    return (
      <div className="card">
        <h3>{title}</h3>
        <p className="muted-note">No breakdown data available yet.</p>
      </div>
    );
  }
  const max = Math.max(1, ...entries.map((e) => Number(e.value) || 0));
  return (
    <div className="card">
      <h3>{title}</h3>
      <div className="stack-sm">
        {entries.map((e) => {
          const pct = Math.round(((Number(e.value) || 0) / max) * 100);
          return (
            <div key={e.label} className="chart-row">
              <div className="chart-row-head">
                <span>{String(e.label).replace(/_/g, " ")}</span>
                <strong>{e.value}</strong>
              </div>
              <div className="chart-track">
                <div className="chart-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function objToEntries(obj) {
  if (!obj || typeof obj !== "object") return [];
  if (Array.isArray(obj)) {
    return obj.map((item) => ({
      label: item._id || item.label || item.date || item.category || "Item",
      value: item.count ?? item.total ?? item.value ?? 0,
    }));
  }
  return Object.entries(obj).map(([k, v]) => ({ label: k, value: Number(v) || 0 }));
}

export function AdminAnalyticsPage() {
  const [days, setDays] = useState("30");
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [protoStats, setProtoStats] = useState(null);
  const [testStats, setTestStats] = useState(null);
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
        return Promise.allSettled([
          getAdminStats(),
          getAdminAnalytics(days),
          getAdminPrototypeStats(),
          getAdminTestReportStats(6),
        ]);
      })
      .then(([sRes, aRes, pRes, tRes]) => {
        if (!active) return;
        if (sRes.status === "fulfilled") setStats(sRes.value?.data || null);
        if (aRes.status === "fulfilled") setAnalytics(aRes.value?.data || null);
        if (pRes.status === "fulfilled") setProtoStats(pRes.value?.data || null);
        if (tRes.status === "fulfilled") setTestStats(tRes.value?.data || null);
        if (sRes.status === "rejected" && aRes.status === "rejected") {
          setError(getApiErrorMessage(sRes.reason, "Failed to load analytics."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const mentorship = analytics?.mentorship || {};
  const impact = analytics?.impact || {};
  const breakdowns = analytics?.breakdowns || {};
  const trends = analytics?.trends || {};

  const awaitingReviewProjects =
    (stats?.projects?.byStatus?.proposal_submitted || 0) +
    (stats?.projects?.byStatus?.prototype_submitted || 0) +
    (stats?.projects?.byStatus?.testing || 0) +
    (stats?.projects?.byStatus?.final_report_submitted || 0);
  const completedProjects = stats?.projects?.completed || 0;
  const ongoingProjects = Math.max(0, (stats?.projects?.total || 0) - completedProjects);

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <span className="editorial-index">ECOSYSTEM ANALYTICS</span>
          <h1 className="portal-title">Platform Analytics</h1>
          <p className="portal-subtitle">
            Real-time metrics across users, problems, project lifecycles, mentorships, and validated impact.
          </p>
        </div>
        <select
          value={days}
          onChange={(e) => setDays(e.target.value)}
          className="filter-select"
          aria-label="Analytics timeframe"
        >
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last 365 days</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !stats && !analytics ? (
        <EmptyState title="No analytics data available" description="" />
      ) : (
        <div className="stack-md">
          {/* Platform Overview Telemetry */}
          <div className="telemetry-strip">
            <div className="telemetry-cell">
              <span className="telemetry-val">{stats?.users?.total ?? 0}</span>
              <span className="telemetry-lbl">Registered Users</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-val">{stats?.problems?.total ?? 0}</span>
              <span className="telemetry-lbl">
                Problems ({stats?.problems?.byVerificationStatus?.verified ?? 0} Verified)
              </span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-val">{ongoingProjects}</span>
              <span className="telemetry-lbl">
                Ongoing Projects ({completedProjects} Completed)
              </span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-val">{mentorship.activeMentorships ?? 0}</span>
              <span className="telemetry-lbl">Ongoing Mentorships</span>
            </div>
          </div>

          {/* Impact & Mentorship Highlights */}
          <div className="review-matrix">
            <div className="review-tile">
              <span className="editorial-index" style={{ marginBottom: 0 }}>IMPACT</span>
              <span className="review-tile-count">{impact.problemsAddressed ?? 0}</span>
              <span className="review-tile-label">Problems Addressed</span>
            </div>
            <div className="review-tile">
              <span className="editorial-index" style={{ marginBottom: 0 }}>VALIDATED</span>
              <span className="review-tile-count">
                {(impact.approvedPrototypes ?? 0) + (impact.approvedFinalReports ?? 0)}
              </span>
              <span className="review-tile-label">Approved Prototypes &amp; Finals</span>
            </div>
            <div className="review-tile">
              <span className="editorial-index" style={{ marginBottom: 0 }}>AVG PASS RATE</span>
              <span className="review-tile-count">
                {stats?.testReports?.avgPassRate !== null &&
                stats?.testReports?.avgPassRate !== undefined
                  ? `${stats.testReports.avgPassRate}%`
                  : "—"}
              </span>
              <span className="review-tile-label">Test Report Pass Rate</span>
            </div>
            <div className="review-tile">
              <span className="editorial-index" style={{ marginBottom: 0 }}>AVG SCORE</span>
              <span className="review-tile-count">
                {stats?.finalReports?.avgFinalScore ?? "—"}
              </span>
              <span className="review-tile-label">Final Report Average Score</span>
            </div>
          </div>

          {/* Problem & Project Analytics */}
          <div className="portal-two-col">
            <BarBreakdown
              title="Problems by Category"
              entries={objToEntries(stats?.problems?.byCategory)}
            />
            <BarBreakdown
              title="Problems by Severity & Verification"
              entries={[
                ...objToEntries(stats?.problems?.byVerificationStatus).map((e) => ({
                  label: `Verification: ${e.label}`,
                  value: e.value,
                })),
                ...objToEntries(stats?.problems?.bySeverity).map((e) => ({
                  label: `Severity: ${e.label}`,
                  value: e.value,
                })),
              ]}
            />
            <BarBreakdown
              title="Problems by Location Type"
              entries={objToEntries(breakdowns.problemsByLocationType)}
            />
            <BarBreakdown
              title="Projects by Lifecycle Stage"
              entries={[
                ...objToEntries(stats?.projects?.byStatus),
                { label: "Awaiting Review (Total)", value: awaitingReviewProjects },
              ]}
            />
            <BarBreakdown
              title="Projects by Category"
              entries={objToEntries(breakdowns.projectsByCategory)}
            />
            <BarBreakdown
              title="Mentorship Analytics"
              entries={[
                { label: "Total Faculty Mentors", value: mentorship.totalMentors ?? 0 },
                { label: "Active Mentorships", value: mentorship.activeMentorships ?? 0 },
                { label: "Pending Requests", value: mentorship.pendingRequests ?? 0 },
                { label: "Accepted Requests", value: mentorship.acceptedRequests ?? 0 },
                { label: "Rejected Requests", value: mentorship.rejectedRequests ?? 0 },
              ]}
            />
            <BarBreakdown
              title="User Distribution & Participation"
              entries={[
                ...objToEntries(stats?.users?.byRole),
                { label: "Total Teams", value: stats?.teams?.total ?? 0 },
                { label: "Active Users", value: stats?.users?.active ?? 0 },
              ]}
            />
            <BarBreakdown
              title="Prototype & Test Report Status"
              entries={[
                ...objToEntries(protoStats?.byStatus || stats?.prototypes?.byStatus).map((e) => ({
                  label: `Prototype: ${e.label}`,
                  value: e.value,
                })),
                ...objToEntries(testStats?.byStatus || stats?.testReports?.byStatus).map((e) => ({
                  label: `Test Report: ${e.label}`,
                  value: e.value,
                })),
              ]}
            />
          </div>

          {/* Time-Series Trends */}
          <div className="portal-two-col">
            <BarBreakdown
              title={`User Registrations (${days}d)`}
              entries={(trends.usersRegistered || []).map((d) => ({ label: d.date, value: d.count }))}
            />
            <BarBreakdown
              title={`Problems & Projects Created (${days}d)`}
              entries={[
                ...(trends.problemsReported || []).map((d) => ({
                  label: `${d.date} (Problems)`,
                  value: d.count,
                })),
                ...(trends.projectsCreated || []).map((d) => ({
                  label: `${d.date} (Projects)`,
                  value: d.count,
                })),
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
