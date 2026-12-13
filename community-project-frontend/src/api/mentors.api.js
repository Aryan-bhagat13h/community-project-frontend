import api from "./axios";

export async function getMentorProfile(facultyId) {
  const response = await api.get(`/students/mentors/${facultyId}`);
  return response.data;
}

export async function findMentorsForTeam(teamId, params = {}) {
  const response = await api.get(`/students/teams/${teamId}/mentors`, { params });
  return response.data;
}

export async function getTeamMentor(teamId) {
  const response = await api.get(`/students/teams/${teamId}/mentor`);
  return response.data;
}

export async function removeTeamMentor(teamId) {
  const response = await api.delete(`/students/teams/${teamId}/mentor`);
  return response.data;
}

export async function requestMentor(teamId, facultyId) {
  const response = await api.post(`/students/teams/${teamId}/mentors/${facultyId}/request`);
  return response.data;
}

export async function cancelMentorRequest(teamId, facultyId) {
  const response = await api.delete(`/students/teams/${teamId}/mentors/${facultyId}/request`);
  return response.data;
}
