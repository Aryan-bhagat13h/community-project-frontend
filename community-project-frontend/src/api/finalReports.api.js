import api from "./axios";

export async function createFinalReport(projectId, payload) {
  const response = await api.post(`/final-reports/projects/${projectId}`, payload);
  return response.data;
}

export async function listMyFinalReports() {
  const response = await api.get("/final-reports/my");
  return response.data;
}

export async function getFinalReportById(finalReportId) {
  const response = await api.get(`/final-reports/${finalReportId}`);
  return response.data;
}

export async function updateFinalReport(finalReportId, payload) {
  const response = await api.patch(`/final-reports/${finalReportId}`, payload);
  return response.data;
}

export async function deleteFinalReport(finalReportId) {
  const response = await api.delete(`/final-reports/${finalReportId}`);
  return response.data;
}

export async function uploadFinalReportDocuments(finalReportId, formData) {
  const response = await api.post(`/final-reports/${finalReportId}/documents`, formData);
  return response.data;
}

export async function deleteFinalReportDocument(finalReportId, documentId) {
  const response = await api.delete(`/final-reports/${finalReportId}/documents/${documentId}`);
  return response.data;
}

export async function submitFinalReport(finalReportId) {
  const response = await api.post(`/final-reports/${finalReportId}/submit`);
  return response.data;
}

export async function resubmitFinalReport(finalReportId, note) {
  const response = await api.post(`/final-reports/${finalReportId}/resubmit`, note ? { note } : {});
  return response.data;
}

export async function getFinalReportEvaluation(finalReportId) {
  const response = await api.get(`/final-reports/${finalReportId}/evaluation`);
  return response.data;
}
