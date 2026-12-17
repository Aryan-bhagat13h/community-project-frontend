import api from "./axios";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
}

// Mentorship
export async function listFacultyMentorshipRequests() {
  const response = await api.get("/faculty/mentorship-requests");
  return response.data;
}

export async function acceptFacultyMentorshipRequest(payload) {
  const response = await api.patch("/faculty/mentorship-requests/accept", payload || {});
  return response.data;
}

export async function rejectFacultyMentorshipRequest(payload) {
  const response = await api.patch("/faculty/mentorship-requests/reject", payload || {});
  return response.data;
}

export async function getCurrentMentorship() {
  const response = await api.get("/faculty/mentorship");
  return response.data;
}

export async function endCurrentMentorship(payload) {
  const response = await api.delete("/faculty/mentorship", payload ? { data: payload } : undefined);
  return response.data;
}

// Proposals
export async function listFacultyProposals(params = {}) {
  const response = await api.get("/faculty/proposals", { params: cleanParams(params) });
  return response.data;
}

export async function getFacultyProposal(proposalId) {
  const response = await api.get(`/faculty/proposals/${proposalId}`);
  return response.data;
}

export async function startProposalReview(proposalId) {
  const response = await api.patch(`/faculty/proposals/${proposalId}/review`);
  return response.data;
}

export async function approveFacultyProposal(proposalId) {
  const response = await api.patch(`/faculty/proposals/${proposalId}/accept`);
  return response.data;
}

export async function rejectFacultyProposal(proposalId, rejectionReason) {
  const response = await api.patch(`/faculty/proposals/${proposalId}/reject`, {
    rejectionReason,
  });
  return response.data;
}

export async function sendProposalSuggestions(proposalId, suggestions) {
  const response = await api.post(`/faculty/proposals/${proposalId}/suggestions`, {
    suggestions,
  });
  return response.data;
}

// Project Progress
export async function getFacultyProjectProgress(projectId, params = {}) {
  const response = await api.get(`/faculty/projects/${projectId}/progress`, {
    params: cleanParams(params),
  });
  return response.data;
}

// Prototypes
export async function listAssignedPrototypes(params = {}) {
  const response = await api.get("/faculty/prototypes/assigned", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getPrototypeReviewQueue() {
  const response = await api.get("/faculty/prototypes/queue");
  return response.data;
}

export async function getFacultyPrototype(prototypeId) {
  const response = await api.get(`/faculty/prototypes/${prototypeId}`);
  return response.data;
}

export async function savePrototypeReview(prototypeId, payload) {
  const response = await api.put(`/faculty/prototypes/${prototypeId}/review`, payload);
  return response.data;
}

export async function addPrototypeComment(prototypeId, payload) {
  const response = await api.post(`/faculty/prototypes/${prototypeId}/comments`, payload);
  return response.data;
}

export async function approveFacultyPrototype(prototypeId, feedback) {
  const response = await api.post(`/faculty/prototypes/${prototypeId}/approve`, {
    ...(feedback ? { feedback } : {}),
  });
  return response.data;
}

export async function requestPrototypeChanges(prototypeId, payload) {
  const response = await api.post(
    `/faculty/prototypes/${prototypeId}/request-changes`,
    payload
  );
  return response.data;
}

export async function rejectFacultyPrototype(prototypeId, payload) {
  const response = await api.post(`/faculty/prototypes/${prototypeId}/reject`, payload);
  return response.data;
}

export async function getFacultyPrototypeReviews(prototypeId) {
  const response = await api.get(`/faculty/prototypes/${prototypeId}/reviews`);
  return response.data;
}

export async function compareFacultyPrototypeVersions(prototypeId, params = {}) {
  const response = await api.get(`/faculty/prototypes/${prototypeId}/compare`, {
    params: cleanParams(params),
  });
  return response.data;
}

// Test Reports
export async function listAssignedTestReports(params = {}) {
  const response = await api.get("/faculty/test-reports", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getFacultyTestReport(testReportId) {
  const response = await api.get(`/faculty/test-reports/${testReportId}`);
  return response.data;
}

export async function startTestReportReview(testReportId) {
  const response = await api.patch(`/faculty/test-reports/${testReportId}/review`);
  return response.data;
}

export async function approveFacultyTestReport(testReportId, payload = {}) {
  const response = await api.post(`/faculty/test-reports/${testReportId}/approve`, payload);
  return response.data;
}

export async function requestTestReportChanges(testReportId, payload) {
  const response = await api.post(
    `/faculty/test-reports/${testReportId}/request-changes`,
    payload
  );
  return response.data;
}

export async function rejectFacultyTestReport(testReportId, payload) {
  const response = await api.post(`/faculty/test-reports/${testReportId}/reject`, payload);
  return response.data;
}

export async function getFacultyTestReportHistory(testReportId) {
  const response = await api.get(`/faculty/test-reports/${testReportId}/history`);
  return response.data;
}

// Final Reports
export async function listAssignedFinalReports(params = {}) {
  const response = await api.get("/faculty/final-reports", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getFacultyFinalReport(finalReportId) {
  const response = await api.get(`/faculty/final-reports/${finalReportId}`);
  return response.data;
}

export async function startFinalReportReview(finalReportId) {
  const response = await api.patch(`/faculty/final-reports/${finalReportId}/review`);
  return response.data;
}

export async function approveFacultyFinalReport(finalReportId, payload) {
  const response = await api.post(`/faculty/final-reports/${finalReportId}/approve`, payload);
  return response.data;
}

export async function requestFinalReportChanges(finalReportId, payload) {
  const response = await api.post(
    `/faculty/final-reports/${finalReportId}/request-changes`,
    payload
  );
  return response.data;
}

export async function rejectFacultyFinalReport(finalReportId, payload) {
  const response = await api.post(`/faculty/final-reports/${finalReportId}/reject`, payload);
  return response.data;
}
