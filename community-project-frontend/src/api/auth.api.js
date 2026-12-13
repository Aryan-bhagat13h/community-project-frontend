import api from "./axios";

export async function checkHealth() {
  const response = await api.get("/healthcheck");
  return response.data;
}

export async function registerUser({ fullname, username, email, password, role }) {
  const response = await api.post("/users/register", {
    fullname,
    username,
    email,
    password,
    ...(role ? { role } : {}),
  });
  return response.data;
}

export async function loginUser({ identifier, password }) {
  const trimmed = identifier.trim();
  const payload = trimmed.includes("@")
    ? { email: trimmed, password }
    : { username: trimmed, password };

  const response = await api.post("/users/login", payload);
  return response.data;
}

export async function refreshAuthToken() {
  const response = await api.post("/users/refresh-token");
  return response.data;
}

export async function logoutUser() {
  const response = await api.post("/users/logout");
  return response.data;
}

export async function getMyProfile() {
  const response = await api.get("/profile/me");
  return response.data;
}
