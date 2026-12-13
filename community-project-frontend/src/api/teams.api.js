import api from "./axios";

export async function createTeam(payload) {
  const response = await api.post("/teams", payload);
  return response.data;
}

export async function listMyTeams() {
  const response = await api.get("/teams/my");
  return response.data;
}

export async function addTeamMembers(teamId, userIds) {
  const response = await api.post(`/teams/${teamId}/members`, { userIds });
  return response.data;
}

export async function removeTeamMember(teamId, memberId) {
  const response = await api.delete(`/teams/${teamId}/members/${memberId}`);
  return response.data;
}

export async function requestJoinTeam(teamId, message) {
  const response = await api.post(`/teams/${teamId}/requests`, { message });
  return response.data;
}

export async function listTeamJoinRequests(teamId) {
  const response = await api.get(`/teams/${teamId}/requests`);
  return response.data;
}

export async function acceptJoinRequest(teamId, requestId) {
  const response = await api.patch(`/teams/${teamId}/requests/${requestId}/accept`);
  return response.data;
}

export async function rejectJoinRequest(teamId, requestId) {
  const response = await api.patch(`/teams/${teamId}/requests/${requestId}/reject`);
  return response.data;
}
