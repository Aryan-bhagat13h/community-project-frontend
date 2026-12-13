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
        <p className="muted-note">No breakdown data returned by the backend.</p>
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
                <span>{e.label}</span>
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
  const [days, setDays] = useState("14");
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
        if (
          sRes.status === "rejected" &&
          aRes.status === "rejected"
        ) {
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

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Platform Analytics</h1>
          <p className="portal-subtitle">
            Live platform metrics, daily trends, prototype statistics, and test report analytics.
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
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !stats && !analytics && !protoStats && !testStats ? (
        <EmptyState title="No analytics data available" description="" />
      ) : (
        <div className="portal-two-col">
          <BarBreakdown
            title="User Distribution"
            entries={[
              { label: "Students", value: stats?.totalStudents ?? stats?.studentsCount ?? 0 },
              { label: "Faculty", value: stats?.totalFaculty ?? stats?.facultyCount ?? 0 },
              { label: "Reporters", value: stats?.totalReporters ?? stats?.reportersCount ?? 0 },
            ]}
          />
          <BarBreakdown
            title="Problems by Verification"
            entries={[
              { label: "Pending", value: stats?.pendingProblems ?? 0 },
              { label: "Verified", value: stats?.verifiedProblems ?? 0 },
              { label: "Rejected", value: stats?.rejectedProblems ?? 0 },
            ]}
          />
          <BarBreakdown
            title="Prototype Statistics"
            entries={objToEntries(protoStats?.byStatus || protoStats)}
          />
          <BarBreakdown
            title="Test Report Statistics"
            entries={objToEntries(testStats?.byStatus || testStats)}
          />
        </div>
      )}
    </div>
  );
}
