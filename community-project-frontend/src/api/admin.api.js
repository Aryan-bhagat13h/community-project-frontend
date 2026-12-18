import api from "./axios";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
  );
}

// Admin Profile & Super Admin
export async function createAdminProfile(payload) {
  const response = await api.post("/admin", payload);
  return response.data;
}

export async function updateAdminProfile(payload) {
  const response = await api.patch("/admin/me", payload);
  return response.data;
}

export async function changeAdminType(userId, adminType) {
  const response = await api.patch(`/admin/${userId}/type`, { adminType });
  return response.data;
}

// Dashboard & Analytics
export async function getAdminStats() {
  const response = await api.get("/admin/dashboard/stats");
  return response.data;
}

export async function getAdminAnalytics(days) {
  const response = await api.get("/admin/dashboard/analytics", {
    params: cleanParams({ days }),
  });
  return response.data;
}

export async function getAdminRecentActivity(limit) {
  const response = await api.get("/admin/activity", {
    params: cleanParams({ limit }),
  });
  return response.data;
}

export async function listAuditLogs(params = {}) {
  const response = await api.get("/admin/audit-logs", {
    params: cleanParams(params),
  });
  return response.data;
}

// Users & Verifications
export async function listAdminUsers(params = {}) {
  const response = await api.get("/admin/users", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getAdminUser(userId) {
  const response = await api.get(`/admin/users/${userId}`);
  return response.data;
}

export async function setAdminUserStatus(userId, isActive, reason) {
  const response = await api.patch(`/admin/users/${userId}/status`, {
    isActive,
    ...(reason ? { reason } : {}),
  });
  return response.data;
}

export async function listFacultyVerifications(params = {}) {
  const response = await api.get("/admin/verifications/faculty", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function verifyFacultyMember(facultyId, verificationStatus, note) {
  const response = await api.patch(`/admin/verifications/faculty/${facultyId}`, {
    verificationStatus,
    ...(note ? { note } : {}),
  });
  return response.data;
}

export async function listReporterVerifications(params = {}) {
  const response = await api.get("/admin/verifications/reporters", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function verifyReporterMember(reporterId, verificationStatus, note) {
  const response = await api.patch(`/admin/verifications/reporters/${reporterId}`, {
    verificationStatus,
    ...(note ? { note } : {}),
  });
  return response.data;
}

// Problems Moderation
export async function listAdminProblems(params = {}) {
  const response = await api.get("/admin/problems", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function autoVerifyAdminProblem(problemId) {
  const response = await api.post(`/admin/problems/${problemId}/auto-verify`);
  return response.data;
}

export async function autoVerifyPendingAdminProblems(limit = 10) {
  const response = await api.post("/admin/problems/auto-verify", { limit });
  return response.data;
}

export async function setProblemVerificationStatus(problemId, verificationStatus) {
  const response = await api.patch(`/admin/problems/${problemId}/status`, {
    verificationStatus,
  });
  return response.data;
}

export async function rejectAdminProblem(problemId, rejectionReason) {
  const response = await api.patch(`/admin/problems/${problemId}/reject`, {
    rejectionReason,
  });
  return response.data;
}

export async function setProblemSeverityUrgency(problemId, severity, urgency) {
  const response = await api.patch(`/admin/problems/${problemId}/severity-urgency`, {
    severity,
    urgency,
  });
  return response.data;
}

// Projects & Proposals
export async function listAdminProjects(params = {}) {
  const response = await api.get("/admin/projects", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getAdminProjectDetails(projectId) {
  const response = await api.get(`/admin/projects/${projectId}`);
  return response.data;
}

export async function setAdminProjectStatus(projectId, status, note) {
  const response = await api.patch(`/admin/projects/${projectId}/status`, {
    status,
    ...(note ? { note } : {}),
  });
  return response.data;
}

export async function listAdminProposals(params = {}) {
  const response = await api.get("/admin/proposals", {
    params: cleanParams(params),
  });
  return response.data;
}

// Test Reports Moderation
export async function listAdminTestReports(params = {}) {
  const response = await api.get("/admin/test-reports", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function getAdminTestReportStats(months) {
  const response = await api.get("/admin/test-reports/statistics", {
    params: cleanParams({ months }),
  });
  return response.data;
}

export async function getAdminTestReport(testReportId) {
  const response = await api.get(`/admin/test-reports/${testReportId}`);
  return response.data;
}

export async function assignTestReportReviewer(testReportId, reviewerId) {
  const response = await api.post(`/admin/test-reports/${testReportId}/assign-reviewer`, {
    reviewerId,
  });
  return response.data;
}

export async function reassignTestReportReviewer(testReportId, reviewerId, reason) {
  const response = await api.post(`/admin/test-reports/${testReportId}/reassign-reviewer`, {
    reviewerId,
    reason,
  });
  return response.data;
}

// Prototypes Moderation
export async function listAdminPrototypes(params = {}) {
  const response = await api.get("/admin/prototypes", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function searchAdminPrototypes(params = {}) {
  const response = await api.get("/admin/prototypes/search", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function filterAdminPrototypes(params = {}) {
  const response = await api.get("/admin/prototypes/filter", {
    params: cleanParams(params),
  });
  return response.data;
}

export async function listPendingAdminPrototypes() {
  const response = await api.get("/admin/prototypes/pending");
  return response.data;
}

export async function getAdminPrototypeStats() {
  const response = await api.get("/admin/prototypes/statistics");
  return response.data;
}

export async function listPrototypeAuditLogs() {
  const response = await api.get("/admin/audit");
  return response.data;
}

export async function getAdminPrototype(prototypeId) {
  const response = await api.get(`/admin/prototypes/${prototypeId}`);
  return response.data;
}

export async function assignPrototypeReviewer(prototypeId, reviewerId) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/assign-reviewer`, {
    reviewerId,
  });
  return response.data;
}

export async function reassignPrototypeReviewer(prototypeId, reviewerId, reason) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/reassign-reviewer`, {
    reviewerId,
    reason,
  });
  return response.data;
}

export async function flagAdminPrototype(prototypeId, reason) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/flag`, { reason });
  return response.data;
}

export async function unflagAdminPrototype(prototypeId) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/unflag`);
  return response.data;
}

export async function removeAdminPrototype(prototypeId, reason) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/remove`, { reason });
  return response.data;
}

export async function restoreAdminPrototype(prototypeId) {
  const response = await api.post(`/admin/prototypes/${prototypeId}/restore`);
  return response.data;
}
