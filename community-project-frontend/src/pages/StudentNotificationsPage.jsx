import { useCallback, useEffect, useState } from "react";
import { Check, CheckCheck, Trash2 } from "lucide-react";
import { getApiErrorMessage } from "../api/axios";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications.api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateFeedback";
import { useNotifications } from "../context/notificationContext";

export function StudentNotificationsPage() {
  const { unreadCount, setUnreadCount, refreshUnreadCount } = useNotifications();
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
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
        return listNotifications({ unreadOnly: unreadOnly || undefined, limit: 30 });
      })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.notifications || [];
        setNotifications(list);
        if (typeof res?.data?.unreadCount === "number") {
          setUnreadCount(Math.max(0, res.data.unreadCount));
        } else {
          setUnreadCount(
            list.filter((n) => !(n.isRead ?? n.read)).length
          );
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, "Failed to load notifications."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [unreadOnly, reloadTick, setUnreadCount]);

  const reload = useCallback(() => setReloadTick((t) => t + 1), []);

  const handleMarkAll = async () => {
    setError("");
    try {
      await markAllNotificationsRead();
      await refreshUnreadCount();
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not mark all notifications as read."));
    }
  };

  const handleMarkOne = async (id) => {
    setError("");
    try {
      await markNotificationRead(id);
      await refreshUnreadCount();
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not mark notification as read."));
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await deleteNotification(id);
      await refreshUnreadCount();
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not delete notification."));
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-title">Notifications</h1>
          <p className="portal-subtitle">
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="portal-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setUnreadOnly((prev) => !prev)}
          >
            {unreadOnly ? "Show All" : "Unread Only"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleMarkAll}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={16} aria-hidden="true" />
            Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={
            unreadOnly ? "You have no unread notifications." : "Your inbox is empty."
          }
        />
      ) : (
        <div className="card">
          <ul className="compact-list">
            {notifications.map((notif) => {
              const nid = notif._id || notif.id;
              const isRead = Boolean(notif.isRead ?? notif.read);
              return (
                <li
                  key={nid}
                  className={`compact-list-item ${isRead ? "" : "is-unread"}`}
                >
                  <div>
                    <div className="badge-row">
                      {!isRead ? <StatusBadge value="pending" /> : null}
                      {notif.type ? <StatusBadge value={notif.type} /> : null}
                    </div>
                    <p className="item-title">{notif.title || notif.message}</p>
                    {notif.title && notif.message ? (
                      <p className="item-sub">{notif.message}</p>
                    ) : null}
                    {notif.createdAt ? (
                      <p className="item-sub">
                        {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    ) : null}
                  </div>
                  <div className="actions-row">
                    {!isRead ? (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleMarkOne(nid)}
                        title="Mark as read"
                      >
                        <Check size={15} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => handleDelete(nid)}
                      title="Delete notification"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
