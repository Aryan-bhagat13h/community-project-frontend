import api from "./axios";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
}

export async function listMyProjects() {
  const response = await api.get("/students/projects");
  return response.data;
}

export async function getStudentProjectById(projectId) {
  const response = await api.get(`/students/projects/${projectId}`);
  return response.data;
}

export async function createStudentProject(payload) {
  const response = await api.post("/students/projects", payload);
  return response.data;
}

export async function updateStudentProject(projectId, payload) {
  const response = await api.patch(`/students/projects/${projectId}`, payload);
  return response.data;
}

export async function deleteStudentProject(projectId) {
  const response = await api.delete(`/students/projects/${projectId}`);
  return response.data;
}

export async function postProjectProgress(projectId, payload) {
  const response = await api.post(`/students/projects/${projectId}/progress`, payload);
  return response.data;
}

export async function listAdminProjects(params = {}) {
  const response = await api.get("/admin/projects", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getAdminPlatformStats() {
  const response = await api.get("/admin/dashboard/stats");
  return response.data;
}
