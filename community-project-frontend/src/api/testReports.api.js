import api from "./axios";

export async function createTestReport(prototypeId, payload) {
  const response = await api.post(`/test-reports/prototypes/${prototypeId}`, payload);
  return response.data;
}

export async function listProjectTestReports(projectId) {
  const response = await api.get(`/test-reports/projects/${projectId}`);
  return response.data;
}

export async function listMyTestReports() {
  const response = await api.get("/test-reports/my");
  return response.data;
}

export async function getTestReportById(testReportId) {
  const response = await api.get(`/test-reports/${testReportId}`);
  return response.data;
}

export async function updateTestReport(testReportId, payload) {
  const response = await api.patch(`/test-reports/${testReportId}`, payload);
  return response.data;
}

export async function deleteTestReport(testReportId, deleteReason) {
  const response = await api.delete(`/test-reports/${testReportId}`, {
    data: { deleteReason },
  });
  return response.data;
}

export async function uploadTestReportEvidence(testReportId, formData) {
  const response = await api.post(`/test-reports/${testReportId}/evidence`, formData);
  return response.data;
}

export async function deleteTestReportEvidence(testReportId, evidenceId) {
  const response = await api.delete(`/test-reports/${testReportId}/evidence/${evidenceId}`);
  return response.data;
}

export async function submitTestReport(testReportId) {
  const response = await api.post(`/test-reports/${testReportId}/submit`);
  return response.data;
}

export async function resubmitTestReport(testReportId, note) {
  const response = await api.post(`/test-reports/${testReportId}/resubmit`, note ? { note } : {});
  return response.data;
}

export async function getTestReportFeedback(testReportId) {
  const response = await api.get(`/test-reports/${testReportId}/feedback`);
  return response.data;
}

export async function getTestReportHistory(testReportId) {
  const response = await api.get(`/test-reports/${testReportId}/history`);
  return response.data;
}
