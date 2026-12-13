import { useCallback, useEffect, useState } from "react";
import {
  getMyProfile,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/auth.api";
import { getApiErrorMessage } from "../api/axios";
import { AuthContext } from "./authContext";

const STORAGE_KEY = "solvesphere_user";

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function extractUserFromPayload(data) {
  if (!data) return null;
  if (data.user && typeof data.user === "object") return data.user;
  if (data.userId && typeof data.userId === "object") return data.userId;
  if ((data._id || data.email || data.username) && data.role) return data;
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const restoreSession = useCallback(async () => {
    try {
      const res = await getMyProfile();
      const data = res?.data;
      const fetchedUser = extractUserFromPayload(data);
      if (fetchedUser) {
        setUser(fetchedUser);
        writeStoredUser(fetchedUser);
      }
      setProfile(data || null);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404) {
        // Authenticated user has not created a base profile yet.
        const stored = readStoredUser();
        setUser(stored);
        setProfile(null);
      } else {
        setUser(null);
        setProfile(null);
        writeStoredUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((res) => {
        if (!active) return;
        const data = res?.data;
        const fetchedUser = extractUserFromPayload(data);
        if (fetchedUser) {
          setUser(fetchedUser);
          writeStoredUser(fetchedUser);
        }
        setProfile(data || null);
      })
      .catch((error) => {
        if (!active) return;
        const status = error?.response?.status;
        if (status === 404) {
          setUser(readStoredUser());
          setProfile(null);
        } else {
          setUser(null);
          setProfile(null);
          writeStoredUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const register = async (formValues) => {
    setAuthError(null);
    try {
      const res = await registerUser(formValues);
      return res;
    } catch (error) {
      const msg = getApiErrorMessage(error, "Registration failed");
      setAuthError(msg);
      throw new Error(msg, { cause: error });
    }
  };

  const login = async (credentials) => {
    setAuthError(null);
    try {
      const res = await loginUser(credentials);
      const loggedInUser = extractUserFromPayload(res?.data);
      if (loggedInUser) {
        setUser(loggedInUser);
        writeStoredUser(loggedInUser);
      }

      try {
        const profileRes = await getMyProfile();
        setProfile(profileRes?.data || null);
        const profileUser = extractUserFromPayload(profileRes?.data);
        if (profileUser) {
          setUser(profileUser);
          writeStoredUser(profileUser);
        }
      } catch (profileErr) {
        if (profileErr?.response?.status !== 404) {
          setProfile(null);
        }
      }

      return loggedInUser;
    } catch (error) {
      const msg = getApiErrorMessage(error, "Login failed");
      setAuthError(msg);
      throw new Error(msg, { cause: error });
    }
  };

  const logout = async () => {
    setAuthError(null);
    try {
      await logoutUser();
    } catch {
      // Clear local auth state even if the cookie is already expired
    } finally {
      setUser(null);
      setProfile(null);
      writeStoredUser(null);
    }
  };

  const value = {
    user,
    profile,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    register,
    login,
    logout,
    restoreSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
