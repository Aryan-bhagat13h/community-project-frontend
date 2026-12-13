import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

export function getDashboardPathForRole(role) {
  switch (role) {
    case "student":
      return "/student/dashboard";
    case "faculty":
      return "/faculty/dashboard";
    case "reporter":
      return "/reporter/dashboard";
    case "admin":
    case "super_admin":
      return "/admin/dashboard";
    default:
      return "/";
  }
}
