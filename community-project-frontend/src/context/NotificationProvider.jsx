import { useCallback, useEffect, useState } from "react";
import { getUnreadNotificationCount } from "../api/notifications.api";
import { useAuth } from "./authContext";
import { NotificationContext } from "./notificationContext";

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await getUnreadNotificationCount();
      const count = Number(res?.data?.unreadCount ?? 0);
      const safeCount = Number.isNaN(count) ? 0 : Math.max(0, count);
      setUnreadCount(safeCount);
      return safeCount;
    } catch {
      return null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        if (active) setUnreadCount(0);
      });
      return () => {
        active = false;
      };
    }

    getUnreadNotificationCount()
      .then((res) => {
        if (!active) return;
        const count = Number(res?.data?.unreadCount ?? 0);
        setUnreadCount(Number.isNaN(count) ? 0 : Math.max(0, count));
      })
      .catch(() => {
        // Keep existing count on transient failure
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
