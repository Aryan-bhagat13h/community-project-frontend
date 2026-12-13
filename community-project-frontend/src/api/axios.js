import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1",
  withCredentials: true,
});

let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const skip = ["/users/login", "/users/register", "/users/refresh-token"];

    if (
      !original ||
      error.response?.status !== 401 ||
      original._retry ||
      skip.includes(original.url)
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      refreshing ??= api.post("/users/refresh-token").finally(() => {
        refreshing = null;
      });
      await refreshing;
      return api(original);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export function getApiErrorMessage(error, fallback = "Something went wrong") {
  const data = error?.response?.data;
  if (data?.message) {
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const details = data.errors
        .map((err) => (typeof err === "string" ? err : err?.message || JSON.stringify(err)))
        .join(", ");
      return `${data.message}: ${details}`;
    }
    return data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export default api;
