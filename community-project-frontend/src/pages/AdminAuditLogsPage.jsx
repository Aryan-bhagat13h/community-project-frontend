import { useCallback, useEffect, useState } from "react";
import { listAuditLogs, listPrototypeAuditLogs } from "../api/admin.api";
import { getApiErrorMessage } from "../api/axios";
import { SearchBar } from "../components/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";

export function AdminAuditLogsPage() {
  const [tab, setTab] = useState("platform");
  const [actionFilter, setActionFilter] = useState("");
  const [targetModel, setTargetModel] = useState("");
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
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
        return tab === "platform"
          ? listAuditLogs({
              page,
              limit: 15,
              action: actionFilter.trim(),
              targetModel: targetModel.trim(),
            })
          : listPrototypeAuditLogs();
      })
      .then((res) => {
        if (!active) return;
        const d = res?.data;
        setLogs(Array.isArray(d) ? d : d?.logs || []);
        setPagination(d?.pagination || null);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load audit logs."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, page, actionFilter, targetModel, reloadTick]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);
  const totalPages = pagination?.totalPages || 1;

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Audit Logs</h1>
          <p className="portal-subtitle">
            Inspect administrative actions, resource changes, and prototype moderation trails.
          </p>
        </div>
      </div>

      <div className="workspace-tabs" role="tablist">
        <button
          type="button"
          className={`workspace-tab ${tab === "platform" ? "is-active" : ""}`}
          onClick={() => {
            setPage(1);
            setTab("platform");
          }}
        >
          Platform Audit Logs
        </button>
        <button
          type="button"
          className={`workspace-tab ${tab === "prototype" ? "is-active" : ""}`}
          onClick={() => {
            setPage(1);
            setTab("prototype");
          }}
        >
          Prototype Audit Logs
        </button>
      </div>

      {tab === "platform" ? (
        <div className="toolbar-row">
          <SearchBar
            value={actionFilter}
            onChange={(val) => {
              setPage(1);
              setActionFilter(val);
            }}
            placeholder="Filter by action (e.g. VERIFY_PROBLEM)..."
          />
          <input
            type="text"
            value={targetModel}
            onChange={(e) => {
              setPage(1);
              setTargetModel(e.target.value);
            }}
            placeholder="Target model (e.g. Problem, User)..."
            className="filter-select"
          />
        </div>
      ) : null}

      {loading ? (
        <LoadingState message="Loading audit logs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit logs found" description="No matching audit entries recorded." />
      ) : (
        <>
          <div className="card">
            <ul className="compact-list">
              {logs.map((log, i) => {
                const actor =
                  typeof log.actor === "object"
                    ? log.actor?.fullname || log.actor?.username || log.actor?.email
                    : log.actor;
                return (
                  <li key={log._id || i} className="compact-list-item">
                    <div>
                      <div className="badge-row">
                        <StatusBadge value={log.action || "event"} />
                        {log.targetModel ? (
                          <span className="tech-chip">{log.targetModel}</span>
                        ) : null}
                      </div>
                      <p className="item-title">
                        Actor: {actor || "System"}
                        {log.targetId ? ` • Target: ${log.targetId}` : ""}
                      </p>
                      {log.reason || log.details ? (
                        <p className="item-sub">
                          {log.reason || JSON.stringify(log.details)}
                        </p>
                      ) : null}
                    </div>
                    {log.createdAt ? (
                      <span className="item-sub">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {tab === "platform" && totalPages > 1 ? (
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
