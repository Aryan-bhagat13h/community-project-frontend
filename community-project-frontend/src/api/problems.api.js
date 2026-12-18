import api from "./axios";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
}

export async function browseStudentProblems(params = {}) {
  const response = await api.get("/students/problems", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getProblemRecommendations(params = {}) {
  const response = await api.get("/students/problems/recommendations", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function submitRecommendationFeedback(problemId, feedback) {
  const response = await api.post(
    `/students/problems/${problemId}/recommendation-feedback`,
    { feedback }
  );
  return response.data;
}

export async function listAdminProblems(params = {}) {
  const response = await api.get("/admin/problems", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getProblemById(problemId) {
  const response = await api.get(`/problems/${problemId}`);
  return response.data;
}

export async function saveProblem(problemId) {
  const response = await api.post(`/students/problems/${problemId}/save`);
  return response.data;
}

export async function unsaveProblem(problemId) {
  const response = await api.delete(`/students/problems/${problemId}/save`);
  return response.data;
}

export async function adoptProblem(problemId) {
  const response = await api.post(`/students/problems/${problemId}/adopt`);
  return response.data;
}

export async function abandonProblem(problemId) {
  const response = await api.post(`/students/problems/${problemId}/abandon`);
  return response.data;
}

export async function getSavedProblems() {
  const response = await api.get("/students/problems/saved");
  return response.data;
}

export async function createProblem(formData) {
  const response = await api.post("/problems", formData);
  return response.data;
}

export async function updateProblem(problemId, payload) {
  const response = await api.patch(`/problems/${problemId}`, payload);
  return response.data;
}

export async function deleteProblem(problemId, deleteReason) {
  const response = await api.delete(`/problems/${problemId}`, {
    data: { deleteReason },
  });
  return response.data;
}

export async function listReporterProblems(params = {}) {
  const response = await api.get("/reporters/problems", {
    params: cleanParams(params),
  });
  return response.data;
}
