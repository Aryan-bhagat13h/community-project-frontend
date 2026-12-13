import api from "./axios";

export async function createProposal(payload) {
  const response = await api.post("/proposals", payload);
  return response.data;
}

export async function listMyProposals() {
  const response = await api.get("/proposals/my");
  return response.data;
}

export async function getProposalById(proposalId) {
  const response = await api.get(`/proposals/${proposalId}`);
  return response.data;
}

export async function updateProposal(proposalId, payload) {
  const response = await api.patch(`/proposals/${proposalId}`, payload);
  return response.data;
}

export async function deleteProposal(proposalId) {
  const response = await api.delete(`/proposals/${proposalId}`);
  return response.data;
}

export async function submitProposal(proposalId) {
  const response = await api.post(`/proposals/${proposalId}/submit`);
  return response.data;
}

export async function resubmitProposal(proposalId, note) {
  const response = await api.post(`/proposals/${proposalId}/resubmit`, note ? { note } : {});
  return response.data;
}

export async function resolveProposalSuggestion(proposalId, suggestionId) {
  const response = await api.patch(`/proposals/${proposalId}/suggestions/${suggestionId}/resolve`);
  return response.data;
}
